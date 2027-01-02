import { leagueTravel } from '../apps/web/src/ruinous-league/league-travel'
import { describe, expect, it } from 'vitest'
import { gmHeroAppearance, initialGmTable } from '@vagabond/domain/gm-table'
import type { GmEnemy, GmHero, GmToken } from '@vagabond/domain/gm-table'
import { applyLeagueEnemyMove, planLeagueEnemyTurn, planLeagueMidlineRetreat, planLeaguePursuitMove, prepareLeagueEnemyAction } from '../apps/web/src/ruinous-league/enemy-turn'
import { acceptLeagueEnemySave, applyLeagueEnemyStrike, beginLeagueEnemyExchange, declineLeagueEnemyReaction,
  leagueAutomaticStrike, leagueEnemySave, leagueEnemySaveChoices, leaguePendingEnemyArea, rollLeagueEnemySave, selectLeagueEnemySave } from '../apps/web/src/ruinous-league/enemy-defense'
import type { EnemyExchange } from '../apps/web/src/ruinous-league/enemy-defense'
import { leagueAntimagicCoverage } from '../apps/web/src/ruinous-league/enemy-antimagic'

function fixture(profileId: string, speed = 30) {
  const board = initialGmTable().sessions[0].encounters[0]
  const enemy: GmEnemy = { id: 1, profileId, name: profileId, hp: 8, maxHp: 8, armor: 0, morale: 8, conditions: [], attacks: '' }
  const hero: GmHero = { id: 1, name: 'Iara', ancestry: '', heroClass: '', notes: '', archived: false,
    hp: 8, maxHp: 8, armor: 1, level: 2, speed: 6, saves: { fortitude: 12, reflex: 13, will: 15 }, conditions: [], ...gmHeroAppearance(),
    combat: { attacks: [], spells: [], luck: 2, fatigue: 0, perks: [], modes: [], modifiers: [] } }
  const actor: GmToken = { id: 1, name: enemy.name, kind: 'enemy', color: 'red', symbol: 'skull', enemyId: enemy.id,
    x: 1, y: 1, speeds: { walk: speed } }
  const target: GmToken = { id: 2, name: hero.name, kind: 'hero', color: 'ink', symbol: 'initials', heroId: hero.id, x: 4, y: 1 }
  Object.assign(board, { columns: 12, rows: 4, enemies: [enemy], heroIds: [hero.id], tokens: [actor, target] })
  return { board, enemy, hero, actor, target }
}

describe('oposição tática da Liga Ruinosa', () => {
  it('does not attack, pursue or retreat from an invisible Hero using ordinary sight or Darksight', () => {
    const { board, enemy, hero, target } = fixture('goblin')
    enemy.goblinRole = 'warrior'
    hero.conditions = ['invisible']
    expect(planLeagueEnemyTurn(board, enemy, [hero])).toEqual({ kind: 'pass' })
    expect(planLeaguePursuitMove(board, enemy, [hero])).toBeUndefined()
    expect(planLeagueMidlineRetreat(board, enemy, [hero])).toBeUndefined()
    const visible = { ...hero, id: 2, conditions: [] }
    board.heroIds.push(2)
    board.tokens.push({ ...target, id: 3, heroId: 2, x: 6 })
    expect(planLeagueEnemyTurn(board, enemy, [hero, visible])).toMatchObject({ kind: 'act', target: 3 })
    hero.conditions = []
    expect(planLeagueEnemyTurn(board, enemy, [hero])).toMatchObject({ kind: 'act', target: 2 })
  })

  it('uses Blindsight to attack an invisible Hero but respects a wall', () => {
    const { board, enemy, hero, target } = fixture('flying-sword')
    hero.conditions = ['invisible']
    target.x = 2
    expect(planLeagueEnemyTurn(board, enemy, [hero])).toMatchObject({ kind: 'act', target: 2 })
    target.x = 3
    board.tokens.push({ id: 3, name: 'Wall', x: 2, y: 0, height: board.rows, kind: 'object', color: 'ink', symbol: 'wall', terrain: 'wall' })
    expect(planLeagueEnemyTurn(board, enemy, [hero]).kind).not.toBe('act')
  })

  it('can catch an invisible Hero in a line aimed at a visible ally', () => {
    const { board, enemy, hero, target } = fixture('mage-shock')
    hero.conditions = ['invisible']
    expect(planLeagueEnemyTurn(board, enemy, [hero])).toEqual({ kind: 'pass' })
    const ally = { ...hero, id: 2, conditions: [] }
    board.heroIds.push(2)
    board.tokens.push({ ...target, id: 3, heroId: 2, x: 5 })
    expect(planLeagueEnemyTurn(board, enemy, [hero, ally])).toMatchObject({
      kind: 'area', geometry: { aim: { x: 5, y: 1 } }, targets: [1, 2],
    })
  })

  it('lets Dungeonheart finish its turn after the reinforcement check', () => {
    const { board, enemy, hero } = fixture('dungeonheart', 0)
    enemy.reinforcementTable = Array<string>(6).fill('rust-monster')
    expect(planLeagueEnemyTurn(board, enemy, [hero])).toEqual({ kind: 'pass' })
  })

  it('applies Difficult Terrain to an attack Save, skipping swimmers in water', () => {
    const { board, enemy, hero } = fixture('skeleton')
    const exchange = beginLeagueEnemyExchange(board, [hero], enemy.id, 21)!
    const actor = exchange.encounter.tokens.find(t => t.enemyId === enemy.id)!
    const target = exchange.encounter.tokens.find(t => t.heroId === hero.id)!
    const key = exchange.queue[0].key
    const cells = [{ x: target.x, y: target.y }]
    exchange.encounter.spellZones = [{ id: 2, caster: 1, kind: 'water', duration: 'round', cells }]
    const save = () => leagueEnemySave(exchange, key)
    expect(save()).toMatchObject({ edge: 'hinder', targetTerrain: true })
    cells.push({ x: actor.x, y: actor.y })
    expect(save()?.edge).toBeUndefined()
    target.movementMode = 'swim'
    target.speeds = { swim: 25 }
    expect(save()).toMatchObject({ edge: 'favor', targetTerrain: false, actorTerrain: true })
    expect(rollLeagueEnemySave(exchange, key, 'roll')?.roll?.groups[0].edge?.kind).toBe('favor')
  })

  it('resolves a skeleton attack with its listed weapon damage', () => {
    const { board, enemy, hero } = fixture('skeleton')
    const exchange = beginLeagueEnemyExchange(board, [hero], enemy.id, 21)!
    const key = exchange.queue[0].key
    const rolled = rollLeagueEnemySave(exchange, key, 'roll')!
    const accepted = acceptLeagueEnemySave(rolled, key)!
    const result = applyLeagueEnemyStrike(accepted, key)!
    expect(result.last?.damage?.groups[0]).toMatchObject({ sides: 6, dice: [expect.any(Array)] })
  })

  it('adds a Bugbear damage die until the target takes its first Action', () => {
    const { board, enemy, hero } = fixture('bugbear')
    board.time = { ...board.time, round: 2 }
    const exchange = beginLeagueEnemyExchange(board, [hero], enemy.id, 21)!
    const key = exchange.queue[0].key
    const rolled = rollLeagueEnemySave(exchange, key, 'roll')!
    const accepted = acceptLeagueEnemySave(rolled, key)!
    expect(applyLeagueEnemyStrike(accepted, key, false, [])?.last?.damage?.groups[0].dice).toHaveLength(2)
    expect(applyLeagueEnemyStrike(accepted, key, false, [hero.id])?.last?.damage?.groups[0].dice).toHaveLength(1)
  })

  it('uses the Goblin Warrior dagger up close and throws it from Near', () => {
    const { board, enemy, hero, target } = fixture('goblin')
    enemy.goblinRole = 'warrior'
    expect(planLeagueEnemyTurn(board, enemy, [hero])).toMatchObject({
      kind: 'act', from: { cost: 0 }, gambit: { id: 'creature-1', kind: 'ranged' },
    })
    target.x = 2
    expect(planLeagueEnemyTurn(board, enemy, [hero])).toMatchObject({
      kind: 'act', from: { cost: 0 }, gambit: { id: 'creature-0', kind: 'melee' },
    })
  })

  it('moves out of antimagic to Cast and uses a physical attack if it cannot move and Cast', () => {
    const { board, enemy, hero, actor } = fixture('hodag')
    actor.x = 3
    const eye: GmEnemy = { ...enemy, id: 2, profileId: 'floating-eye', name: 'Floating eye' }
    board.enemies.push(eye)
    board.tokens.push({ ...actor, id: 3, enemyId: eye.id, name: eye.name, x: 1, facing: 'east' })
    const covers = leagueAntimagicCoverage(board)!
    expect(covers(actor)).toBe(true)
    const cast = prepareLeagueEnemyAction(board, enemy, [hero])
    expect(cast.plan).toMatchObject({ kind: 'area', gambit: { kind: 'cast' } })
    expect(covers(cast.board.tokens[0])).toBe(false)
    expect(cast.board.tokens[0].movement?.spent).toBeGreaterThan(0)
    expect(cast.checks.map(({ action }) => action)).toEqual(['creature-0'])
    const dazed = { ...enemy, conditions: ['dazed' as const] }
    const physical = prepareLeagueEnemyAction(board, dazed, [hero])
    expect(physical.plan).toMatchObject({ kind: 'act', from: { cost: 0 }, gambit: { kind: 'melee' } })
    expect(physical.checks.map(({ action }) => action)).toEqual(['creature-1'])
    eye.conditions = ['blinded']
    expect(planLeagueEnemyTurn(board, dazed, [hero])).toMatchObject({ kind: 'area', from: { cost: 0 }, gambit: { kind: 'cast' } })
  })

  it('moves a Frontline creature into Close range and selects the first viable combo', () => {
    const { board, enemy, hero } = fixture('bear')
    const plan = planLeagueEnemyTurn(board, enemy, [hero])
    expect(plan).toMatchObject({ kind: 'act', from: { point: { x: 3, y: 1 }, cost: 10, mode: 'walk' }, target: 2,
      strikes: [{ count: 2, action: { names: [expect.any(String), 'Claws'] } }, { count: 1, action: { names: [expect.any(String), 'Bite'] } }] })
    expect(planLeagueEnemyTurn(board, { ...enemy, recharges: [{ action: 'creature-1', die: 4 }] }, [hero]))
      .toMatchObject({ kind: 'act', strikes: [{ count: 1, action: { names: [expect.any(String), 'Bite'] } }] })
    const prepared = prepareLeagueEnemyAction(board, enemy, [hero])
    expect(prepared.board.tokens[0]).toMatchObject({ x: 3, y: 1, movement: { spent: 10 } })
    expect(prepared.checks.map(({ action }) => action)).toEqual(['creature-1', 'creature-1', 'creature-2'])
    expect(prepared.checks.every(({ target, outcome, usedLuck }) => target?.type === 'hero' && target.id === hero.id
      && outcome === undefined && usedLuck === undefined)).toBe(true)
    expect(new Set(prepared.checks.map(({ key }) => key)).size).toBe(3)
  })

  it('rejects attacks through a wall and refuses an occupied or unreachable move', () => {
    const { board, enemy, hero, actor, target } = fixture('archer')
    const wall: GmToken = { id: 3, name: 'Wall', kind: 'object', symbol: 'wall', terrain: 'wall', color: 'ink', x: 2, y: 0, height: 4 }
    board.tokens = [actor, target, wall]
    expect(planLeagueEnemyTurn(board, enemy, [hero]).kind).not.toBe('act')
    expect(applyLeagueEnemyMove(board, enemy, [hero], target, 'walk')).toBe(board)
    expect(applyLeagueEnemyMove(board, enemy, [hero], { x: 3, y: 1 }, 'walk')).toBe(board)
  })

  it('lets an Amorphous enemy cross and end in occupied spaces while keeping walls solid', () => {
    const { board, enemy, hero, actor } = fixture('ochre-jelly', 10)
    const ally = { ...enemy, id: 2, name: 'Ally' }
    board.enemies.push(ally)
    board.tokens.push({ ...actor, id: 3, enemyId: ally.id, name: ally.name, x: 3 },
      { id: 4, name: 'North wall', x: 0, y: 0, width: 12, kind: 'object', symbol: 'wall', terrain: 'wall', color: 'ink' },
      { id: 5, name: 'South wall', x: 0, y: 2, width: 12, height: 2, kind: 'object', symbol: 'wall', terrain: 'wall', color: 'ink' })
    expect(planLeagueEnemyTurn(board, enemy, [hero])).toMatchObject({
      kind: 'act', from: { point: { x: 3, y: 1 }, mode: 'walk', cost: 10 },
    })
    const occupied = applyLeagueEnemyMove(board, enemy, [hero], { x: 3, y: 1 }, 'walk')
    expect(occupied.tokens[0]).toMatchObject({ x: 3, y: 1, movement: { spent: 10 } })
    expect(applyLeagueEnemyMove(board, { ...enemy, profileId: 'bear' }, [hero], { x: 3, y: 1 }, 'walk')).toBe(board)
    expect(applyLeagueEnemyMove(board, enemy, [hero], { x: 2, y: 0 }, 'walk')).toBe(board)
    actor.speeds = { walk: 20 }
    expect(applyLeagueEnemyMove(board, enemy, [hero], { x: 4, y: 1 }, 'walk').tokens[0])
      .toMatchObject({ x: 4, y: 1, movement: { spent: 15 } })
    expect(applyLeagueEnemyMove(board, enemy, [hero], { x: 5, y: 1 }, 'walk').tokens[0])
      .toMatchObject({ x: 5, y: 1, movement: { spent: 20 } })
  })

  it('keeps a Backline attacker at Far distance when the path and its attack allow it', () => {
    const { board, enemy, hero, target } = fixture('archer')
    target.x = 2
    expect(planLeagueEnemyTurn(board, enemy, [hero])).toMatchObject({ kind: 'act', target: target.id,
      from: { point: { x: 1, y: 1 }, cost: 0 }, strikes: [{ action: { names: [expect.any(String), 'Longbow'] } }] })
    target.x = 6
    expect(planLeagueEnemyTurn(board, enemy, [hero])).toMatchObject({ kind: 'act', target: target.id,
      from: { point: { x: 0, y: 0 }, mode: 'walk' } })
  })

  it('charges movement once and lets Midline retreat with its remaining movement', () => {
    const { board, enemy, hero } = fixture('bat-giant', 15)
    const plan = planLeagueEnemyTurn(board, enemy, [hero])
    if (plan.kind !== 'act' || !plan.from.mode) throw new Error('Expected a move and bite')
    const moved = applyLeagueEnemyMove(board, enemy, [hero], plan.from.point, plan.from.mode)
    expect(moved.tokens[0]).toMatchObject({ x: 3, y: 1, movement: { spent: 10 } })
    expect(leagueTravel(moved.tokens[0])).toEqual([{ x: 1, y: 1 }, { x: 3, y: 1 }])
    expect(leagueTravel(structuredClone(moved.tokens[0]))).toBeUndefined()
    expect(board.tokens[0]).toMatchObject({ x: 1, y: 1 })
    expect(planLeagueMidlineRetreat(moved, enemy, [hero])).toMatchObject({ point: { x: 2, y: 1 }, cost: 5 })
    expect(planLeagueMidlineRetreat(JSON.parse(JSON.stringify(moved)), enemy, [hero])).toEqual(planLeagueMidlineRetreat(moved, enemy, [hero]))
    expect(planLeagueMidlineRetreat(moved, { ...enemy, hp: 4 }, [hero])).toBeUndefined()
    expect(planLeagueEnemyTurn({ ...moved, acted: { heroIds: [], enemyIds: [enemy.id] } }, enemy, [hero])).toEqual({ kind: 'pass' })
  })

  it('does not attack and move on the same Dazed turn or select a defeated target', () => {
    const { board, enemy, hero } = fixture('bear')
    expect(planLeagueEnemyTurn(board, { ...enemy, conditions: ['dazed'] }, [hero]).kind).toBe('move')
    const dazed = { ...enemy, conditions: ['dazed'] as GmEnemy['conditions'] }
    const moved = applyLeagueEnemyMove(board, dazed, [hero], { x: 3, y: 1 }, 'walk')
    expect(planLeagueEnemyTurn(moved, dazed, [hero]).kind).toBe('pass')
    expect(planLeagueEnemyTurn(board, enemy, [{ ...hero, hp: 0 }]).kind).toBe('pass')
  })
})

describe('resolução de ataques inimigos da Liga Ruinosa', () => {
  function resolveNextStrike(exchange: EnemyExchange) {
    const [{ key }] = exchange.queue
    const roll = rollLeagueEnemySave(exchange, key, 'roll')!
    return applyLeagueEnemyStrike(acceptLeagueEnemySave(roll, key)!, key)!
  }

  it('recharges Web Shot after a passed or failed Reflex Save and places a web only on a hit', () => {
    const { board, enemy, hero, target } = fixture('spider-giant')
    const failed = resolveNextStrike(beginLeagueEnemyExchange(board, [hero], enemy.id, 113)!)
    expect(failed.last?.receipt).toMatchObject({ confirmedDamage: 0, confirmedCondition: 'restrained' })
    const web = failed.encounter.tokens.find(({ spiderWeb }) => spiderWeb)
    expect(web).toMatchObject({ x: target.x, y: target.y, terrain: 'difficult', spiderWeb: { hero: hero.id, hp: 4 } })
    expect(failed.heroes[0].effects).toContainEqual(expect.objectContaining({ webSource: web?.id }))
    expect(failed.encounter.enemies[0].recharges).toEqual([{ action: 'creature-0', die: 4 }])

    const passed = resolveNextStrike(beginLeagueEnemyExchange(board, [{ ...hero, saves: { ...hero.saves, reflex: 2 } }], enemy.id, 12345)!)
    expect(passed.last?.receipt.confirmedOutcome).toBe('pass')
    expect(passed.encounter.tokens.some(({ spiderWeb }) => spiderWeb)).toBe(false)
    expect(passed.encounter.enemies[0].recharges).toEqual([{ action: 'creature-0', die: 4 }])
  })

  it('rolls Giant Spider venom once after a failed Endure Save and gives it one countdown', () => {
    const { board, enemy, hero, target } = fixture('spider-giant')
    target.x = 2
    enemy.recharges = [{ action: 'creature-0', die: 4 }]
    const start = beginLeagueEnemyExchange(board, [hero], enemy.id, 17)!
    const key = start.queue[0].key
    const first = acceptLeagueEnemySave(rollLeagueEnemySave(start, key, 'roll')!, key)!
    expect(leagueEnemySave(first, key)).toMatchObject({ save: 'fortitude', secondary: true })
    const saved = acceptLeagueEnemySave(rollLeagueEnemySave(first, key, 'roll')!, key)!
    const warded = applyLeagueEnemyStrike(saved, key, true)!
    expect(warded.incoming?.venom?.groups[0].dice).toEqual([[1]])
    const finished = applyLeagueEnemyStrike(JSON.parse(JSON.stringify({ ...warded, ward: undefined })), key)!
    expect(finished.random).toBe(warded.random)
    expect(finished.last?.receipt).toMatchObject({ confirmedDamage: 3, confirmedCondition: 'sickened' })
    expect(finished.heroes[0]).toMatchObject({ hp: 5, conditions: ['sickened', 'paralyzed'], effects: [
      { die: 8, sicknessDamage: { poison: true, countdownOnly: true, paralysis: true } },
    ] })

    const tough = { ...hero, saves: { ...hero.saves, fortitude: 2 } }
    const ready = beginLeagueEnemyExchange(board, [tough], enemy.id, 17)!
    const afterReflex = acceptLeagueEnemySave(rollLeagueEnemySave(ready, ready.queue[0].key, 'roll')!, ready.queue[0].key)!
    const passed = resolveNextStrike(afterReflex)
    expect(passed.last?.receipt.confirmedDamage).toBe(2)
    expect(passed.last?.venom).toBeUndefined()
    expect(passed.heroes[0].conditions).toEqual([])
  })

  it('uses the once-daily petrifying Glare first and consumes its use on a passed Save too', () => {
    const { board, enemy, hero } = fixture('floating-eye')
    const failed = beginLeagueEnemyExchange(board, [hero], enemy.id, 113)!
    expect(failed.queue[0].action).toBe('creature-0')
    expect(leagueEnemySave(failed, failed.queue[0].key)).toMatchObject({ save: 'fortitude' })
    const finished = resolveNextStrike(failed)
    expect(finished.heroes[0]).toMatchObject({ hp: 8, conditions: ['incapacitated'],
      effects: [{ name: 'petrification', condition: 'incapacitated', timing: 'round', die: 4 }] })
    expect(finished.encounter.enemies[0].dailyUses).toEqual([{ action: 'creature-0', spent: 1 }])
    const passed = resolveNextStrike(beginLeagueEnemyExchange(board, [hero], enemy.id, 12345)!)
    expect(passed.heroes[0].conditions).toEqual([])
    expect(passed.encounter.enemies[0].dailyUses).toEqual([{ action: 'creature-0', spent: 1 }])
  })

  it('resolves a condition-only cone per Hero and selects Enrage while Muddle recharges', () => {
    const { board, enemy, hero, target } = fixture('floating-eye')
    enemy.dailyUses = [{ action: 'creature-0', spent: 1 }]
    const ally = { ...hero, id: 2, name: 'Lia' }
    board.heroIds.push(ally.id)
    board.tokens.push({ ...target, id: 3, heroId: ally.id, name: ally.name, y: 2 })
    const started = beginLeagueEnemyExchange(board, [hero, ally], enemy.id, 55)!
    expect(started.area?.geometry.delivery).toBe('cone')
    expect(started.queue.map(({ action }) => action)).toEqual(['creature-1', 'creature-1'])
    expect(leagueEnemySave(started, started.queue[0].key)).toMatchObject({ save: 'will' })
    const first = resolveNextStrike(started)
    expect(first.last?.receipt).toMatchObject({ confirmedDamage: 0, confirmedCondition: 'confused' })
    expect(first.last?.damage).toBeUndefined()
    const done = resolveNextStrike(first)
    expect(done.heroes.map(({ hp, conditions }) => ({ hp, conditions }))).toEqual([
      { hp: 8, conditions: ['confused'] }, { hp: 8, conditions: [] },
    ])
    expect(done.encounter.enemies[0].recharges).toEqual([{ action: 'creature-1', die: 4 }])
    const enraged = beginLeagueEnemyExchange({ ...done.encounter, acted: undefined }, done.heroes, enemy.id, 55)!
    expect(enraged.queue[0].action).toBe('creature-2')
    const effect = resolveNextStrike(enraged)
    expect(effect.last?.receipt).toMatchObject({ confirmedDamage: 0, confirmedCondition: 'berserk' })
  })

  it('resumes a failed Reflex Save and a distinct Endure Save before applying damage and a timed condition once', () => {
    const { board, enemy, hero } = fixture('bat-giant')
    const started = beginLeagueEnemyExchange(board, [hero], enemy.id, 1)!
    const key = started.queue[0].key
    expect(leagueEnemySave(started, key)).toMatchObject({ save: 'reflex', difficulty: 13, secondary: false })
    expect(applyLeagueEnemyStrike(started, key)).toBeUndefined()
    const rolled = rollLeagueEnemySave(started, key, 'roll')!
    expect(rolled.roll?.groups[0].dice).toEqual([[1]])
    const loaded: EnemyExchange = JSON.parse(JSON.stringify(rolled))
    expect(rollLeagueEnemySave(loaded, key, 'roll')).toBeUndefined()
    const failed = acceptLeagueEnemySave(loaded, key)!
    expect(failed.heroes[0].hp).toBe(8)
    expect(leagueEnemySave(failed, key)).toMatchObject({ save: 'fortitude', difficulty: 12, secondary: true })
    expect(applyLeagueEnemyStrike(failed, key)).toBeUndefined()
    const secondary = rollLeagueEnemySave(failed, key, 'roll')!
    const resolved = applyLeagueEnemyStrike(acceptLeagueEnemySave(secondary, key)!, key)!
    expect(resolved.last?.receipt).toMatchObject({ confirmedDamage: 2, confirmedCondition: 'sickened', confirmedOutcome: 'fail' })
    expect(resolved.heroes[0]).toMatchObject({ hp: 6, conditions: ['sickened'], effects: [{ condition: 'sickened', die: 6, timing: 'day' }] })
    expect(resolved.encounter.acted?.enemyIds).toEqual([enemy.id])
    expect(applyLeagueEnemyStrike(JSON.parse(JSON.stringify(resolved)), key)).toBeUndefined()
  })

  it('spends Luck only when requested, keeps the Favor die during a d20 reroll, and opens an action window on a critical', () => {
    const { board, enemy, hero } = fixture('archer')
    const started = beginLeagueEnemyExchange(board, [hero], enemy.id, 5021)!
    const key = started.queue[0].key
    const favored = rollLeagueEnemySave(started, key, 'favor')!
    expect(favored.roll?.groups[0]).toMatchObject({ dice: [[6]], edge: { kind: 'favor', faces: [6] } })
    expect(favored.heroes[0].combat?.luck).toBe(1)
    const critical = rollLeagueEnemySave(favored, key, 'reroll-d20')!
    expect(critical.roll?.groups[0]).toMatchObject({ dice: [[20]], edge: { kind: 'favor', faces: [6] } })
    expect(critical.heroes[0].combat?.luck).toBe(0)
    expect(acceptLeagueEnemySave(critical, key)).toBeUndefined()
    const withLuck = acceptLeagueEnemySave(critical, key, 'luck')!
    expect(withLuck.heroes[0].combat?.luck).toBe(1)
    const avoided = acceptLeagueEnemySave(critical, key, 'avoid')!
    expect(avoided.heroes[0].combat?.luck).toBe(0)
    const resolved = applyLeagueEnemyStrike(avoided, key)!
    expect(resolved.heroes[0].hp).toBe(8)
    expect(resolved.reaction).toBe(hero.id)
    expect(declineLeagueEnemyReaction(resolved, hero.id).reaction).toBeUndefined()
  })

  it('does not silently execute a combo whose special effect needs a resolver', () => {
    const { board, enemy, hero } = fixture('hag-grove')
    expect(planLeagueEnemyTurn(board, enemy, [hero]).kind).toBe('act')
    expect(beginLeagueEnemyExchange(board, [hero], enemy.id, 1)).toBeUndefined()
    expect(board.tokens[0]).toMatchObject({ x: 1, y: 1 })
  })

  it('only makes the follow-up automatic when both setup strikes hit the same target', () => {
    const { board, enemy, hero } = fixture('bear')
    const target = { ...hero, hp: 40, maxHp: 40 }
    const double = beginLeagueEnemyExchange(board, [target], enemy.id, 21)!
    const first = resolveNextStrike(double)
    expect(first.combo?.firstHit).toBe(true)
    const second = resolveNextStrike(JSON.parse(JSON.stringify(first)))
    const [{ key }] = second.queue
    expect(leagueAutomaticStrike(second, key)).toBe(true)
    expect(leagueEnemySave(second, key)).toBeUndefined()
    expect(rollLeagueEnemySave(second, key, 'roll')).toBeUndefined()
    const applied = applyLeagueEnemyStrike(second, key)!
    expect(applied.last?.receipt).toMatchObject({ confirmedDamage: 7, confirmedOutcome: 'fail' })
    expect(applied.queue).toEqual([])

    const single = beginLeagueEnemyExchange(board, [target], enemy.id, 1)!
    const ordinary = resolveNextStrike(resolveNextStrike(single))
    expect(leagueAutomaticStrike(ordinary, ordinary.queue[0].key)).toBe(false)
    expect(leagueEnemySave(ordinary, ordinary.queue[0].key)?.save).toBe('reflex')
  })

  it('rolls the additional combo damage with the second strike and applies Armor once', () => {
    const { board, enemy, hero } = fixture('owl-bear')
    const exchange = beginLeagueEnemyExchange(board, [{ ...hero, hp: 40, maxHp: 40, armor: 3 }], enemy.id, 21)!
    const first = resolveNextStrike(exchange)
    const second = resolveNextStrike(first)
    const dice = second.last?.damage?.groups ?? []
    expect(dice.map(({ sides, dice: rolls }) => [sides, rolls.length])).toEqual([[8, 1], [8, 2]])
    const raw = dice.flatMap(({ dice: rolls }) => rolls.flat()).reduce((sum, face) => sum + face, 0)
    expect(second.last?.receipt.confirmedDamage).toBe(raw - 3)
    expect(leagueEnemySave(second, second.queue[0].key)).toMatchObject({ save: 'reflex' })
  })

  it('replaces or adds damage dice only when the printed failed Save condition applies', () => {
    const noble = fixture('noble')
    const hero = { ...noble.hero, hp: 40, maxHp: 40 }
    const rapier = resolveNextStrike(beginLeagueEnemyExchange(noble.board, [hero], noble.enemy.id, 1)!)
    expect(rapier.last?.damage?.groups).toMatchObject([{ sides: 6, dice: [[1], [4]] }])
    expect(rapier.last?.receipt.confirmedDamage).toBe(4)

    const yeti = fixture('yeti')
    const penalized = resolveNextStrike(beginLeagueEnemyExchange(yeti.board, [hero], yeti.enemy.id, 1)!)
    expect(penalized.last?.damage?.groups.map(({ sides, dice }) => [sides, dice.length])).toEqual([[6, 1], [8, 2]])
    // At Difficulty 5 the same die misses by four, so only the printed base hit applies.
    const ordinary = resolveNextStrike(beginLeagueEnemyExchange(yeti.board, [{ ...hero, saves: { ...hero.saves, reflex: 5 } }], yeti.enemy.id, 1)!)
    expect(ordinary.last?.damage?.groups.map(({ sides, dice }) => [sides, dice.length])).toEqual([[6, 1]])
  })

  it('shares an area damage roll, retains separate Save outcomes, and counts one daily use', () => {
    const { board, enemy, hero } = fixture('mage-shock')
    const second = { ...hero, id: 2, name: 'Lia', hp: 40, maxHp: 40, armor: 2 }
    const sheltered = { ...second, id: 3, name: 'Dora' }
    const heroes = [{ ...hero, hp: 1 }, second, sheltered]
    board.heroIds.push(2, 3)
    board.tokens.push(
      { id: 3, heroId: second.id, name: second.name, x: 5, y: 1, kind: 'hero', color: 'green', symbol: 'initials' },
      { id: 4, heroId: sheltered.id, name: sheltered.name, x: 7, y: 1, kind: 'hero', color: 'green', symbol: 'initials' },
      { id: 5, name: 'Wall', x: 6, y: 0, height: board.rows, kind: 'object', color: 'ink', symbol: 'wall', terrain: 'wall' },
    )
    const exchange = beginLeagueEnemyExchange(board, heroes, enemy.id, 1)!
    expect(exchange.area?.geometry).toMatchObject({ delivery: 'line', sizeFeet: 30 })
    expect(exchange.queue.map(({ target }) => target?.id)).toEqual([1, 2])
    const first = resolveNextStrike(exchange)
    expect(first.heroes[0].hp).toBe(0)
    expect(first.heroes[0].effects).toMatchObject([{ condition: 'dazed', die: 6 }])
    expect(first.queue.map(({ target }) => target?.id)).toEqual([2])
    expect(first.area?.damage?.groups).toMatchObject([{ sides: 6, dice: [[1], [4], [1]] }])
    const resumed = JSON.parse(JSON.stringify(first)) as EnemyExchange
    const secondKey = resumed.queue[0].key
    const confirmed = acceptLeagueEnemySave(rollLeagueEnemySave(resumed, secondKey, 'roll')!, secondKey)!
    const applied = applyLeagueEnemyStrike(confirmed, secondKey)!
    expect(applied.random).toBe(confirmed.random)
    expect(applied.last?.damage).toEqual(first.area?.damage)
    expect(applied.heroes[1]).toMatchObject({ hp: 36, effects: [{ condition: 'dazed', die: 4 }] })
    expect(applied.heroes[2]).toEqual(sheltered)
    const caster = applied.encounter.enemies[0]
    expect(caster.dailyUses).toEqual([{ action: 'creature-0', spent: 1 }])
    const next = planLeagueEnemyTurn({ ...applied.encounter, acted: undefined }, caster, applied.heroes)
    expect(next).toMatchObject({ kind: 'area', gambit: { id: 'creature-1' } })
  })

  it('recharges a selective Aura once and leaves the caster’s adjacent allies untouched', () => {
    const { board, enemy, hero, target } = fixture('wolf-winter')
    const ally: GmEnemy = { ...enemy, id: 9, profileId: 'bear', name: 'Allied beast' }
    target.x = 2
    board.enemies.push(ally)
    board.tokens.push({ id: 3, enemyId: ally.id, name: ally.name, x: 1, y: 2, kind: 'enemy', color: 'red', symbol: 'skull' })
    const exchange = beginLeagueEnemyExchange(board, [{ ...hero, hp: 40 }], enemy.id, 1)!
    expect(exchange.area?.geometry.delivery).toBe('aura')
    expect(exchange.queue.map(({ target }) => target)).toEqual([{ id: hero.id, name: hero.name, type: 'hero' }])
    const applied = resolveNextStrike(exchange)
    expect(applied.encounter.enemies[0].recharges).toEqual([{ action: 'creature-0', die: 4 }])
    expect(applied.encounter.enemies[1].hp).toBe(ally.hp)
  })

  it('lets each targeted Hero choose a Save, even when Reflex would automatically fail', () => {
    const { board, enemy, hero, target } = fixture('hodag')
    const first = { ...hero, hp: 40, conditions: ['paralyzed'] as GmHero['conditions'], saves: { ...hero.saves, fortitude: 1 } }
    const second = { ...hero, id: 2, name: 'Lia', hp: 40, saves: { ...hero.saves, reflex: 20 } }
    board.heroIds.push(second.id)
    board.tokens.push({ ...target, id: 3, heroId: second.id, name: second.name, x: target.x + 1 })
    const exchange = beginLeagueEnemyExchange(board, [first, second], enemy.id, 1)!
    expect(exchange.area?.geometry.delivery).toBe('cone')
    const [opening, following] = exchange.queue
    expect(leagueEnemySaveChoices(exchange, opening.key)).toMatchObject([
      { save: 'reflex', difficulty: 13, unable: true }, { save: 'fortitude', difficulty: 1, unable: false },
    ])
    expect(applyLeagueEnemyStrike(exchange, opening.key)).toBeUndefined()
    expect(rollLeagueEnemySave(exchange, opening.key, 'roll')).toBeUndefined()
    expect(selectLeagueEnemySave(exchange, opening.key, 'will')).toBeUndefined()
    const automatic = selectLeagueEnemySave(exchange, opening.key, 'reflex')!
    expect(rollLeagueEnemySave(automatic, opening.key, 'roll')).toBeUndefined()
    expect(acceptLeagueEnemySave(automatic, opening.key)).toMatchObject({ random: exchange.random,
      queue: [{ difficulty: 13, outcome: 'fail' }, following] })
    const selected = selectLeagueEnemySave(exchange, opening.key, 'fortitude')!
    const rolled = rollLeagueEnemySave(selected, opening.key, 'roll')!
    expect(selectLeagueEnemySave(rolled, opening.key, 'reflex')).toBeUndefined()
    const protectedHero = applyLeagueEnemyStrike(acceptLeagueEnemySave(rolled, opening.key)!, opening.key)!
    expect(protectedHero.last?.receipt).toMatchObject({ difficulty: 1, confirmedDamage: 0 })
    expect(protectedHero.selectedSave).toBeUndefined()
    const reflex = selectLeagueEnemySave(protectedHero, following.key, 'reflex')!
    const hit = resolveNextStrike(reflex)
    expect(hit.last?.receipt).toMatchObject({ difficulty: 20, confirmedOutcome: 'fail' })
    expect(hit.last?.damage?.groups).toMatchObject([{ sides: 6, dice: [expect.any(Array), expect.any(Array), expect.any(Array)] }])
  })

  it('continues a mixed combo into the area after the target of the direct attacks falls', () => {
    const { board, enemy, hero, target } = fixture('dragon-turtle', 0)
    const close = { ...hero, hp: 1 }
    const second = { ...hero, id: 2, name: 'Lia', hp: 40 }
    const third = { ...second, id: 3, name: 'Dora' }
    target.x = 2
    board.heroIds.push(2, 3)
    board.tokens.push({ ...target, id: 3, heroId: second.id, name: second.name, x: 3 },
      { ...target, id: 4, heroId: third.id, name: third.name, x: 4 })
    const started = beginLeagueEnemyExchange(board, [close, second, third], enemy.id, 1)!
    expect(started.area).toMatchObject({ geometry: { aim: { x: 2, y: 1 } }, mixed: true })
    expect(started.queue.map(({ action }) => action)).toEqual([
      'creature-2', 'creature-2', 'creature-1', 'creature-1', 'creature-1',
    ])
    expect(leaguePendingEnemyArea(started)).toBeUndefined()
    const claw = resolveNextStrike(started)
    const roll = claw.last?.damage?.groups[0]
    expect(roll?.dice).toHaveLength(2)
    expect(claw.last?.receipt.rawDamage).toBe(roll!.dice[0][0] + roll!.dice[1][0])
    expect(claw.heroes[0].hp).toBe(0)
    expect(claw.queue.map(({ target }) => target?.id)).toEqual([2, 3])
    expect(leaguePendingEnemyArea(claw)?.geometry.delivery).toBe('cone')
    const [opening, following] = claw.queue
    const first = applyLeagueEnemyStrike({ ...claw, queue: [{ ...opening, outcome: 'fail' }, following] }, opening.key)!
    expect(first.area?.damage?.groups[0]).toMatchObject({ sides: 6, dice: Array.from({length: 8}, () => expect.any(Array)) })
    const resumed = JSON.parse(JSON.stringify(first)) as EnemyExchange
    const done = applyLeagueEnemyStrike({ ...resumed, queue: [{ ...following, outcome: 'fail' }] }, following.key)!
    expect(done.last?.damage).toEqual(first.area?.damage)
    expect(done.random).toBe(first.random)
    expect(done.encounter.enemies[0].recharges).toEqual([{ action: 'creature-1', die: 6 }])
    expect(done.encounter.acted?.enemyIds).toEqual([enemy.id])
  })

  it('shares an area Fatigue roll and bypasses Armor without bypassing immunity', () => {
    const { board, enemy, hero, target } = fixture('golem-iron', 0)
    const tired = { ...hero, armor: 9, combat: { ...hero.combat!, fatigue: 4 } }
    const second = { ...hero, id: 2, name: 'Lia', armor: 9 }
    const immune: GmHero = { ...hero, id: 3, name: 'Dora', combat: { ...hero.combat!, immunities: ['fatigued'] } }
    target.x = 2
    board.heroIds.push(2, 3)
    board.tokens.push({ ...target, id: 3, heroId: second.id, name: second.name, y: 2 },
      { ...target, id: 4, heroId: immune.id, name: immune.name, x: 3 })
    const exchange = beginLeagueEnemyExchange(board, [tired, second, immune], enemy.id, 1)!
    expect(leaguePendingEnemyArea(exchange)?.geometry.delivery).toBe('cube')
    const fatigueHit = (state: EnemyExchange) => {
      const [strike, ...rest] = state.queue
      return applyLeagueEnemyStrike({ ...state, queue: [{ ...strike, outcome: 'fail' }, ...rest] }, strike.key)!
    }
    const first = fatigueHit(exchange)
    expect(first.heroes[0]).toMatchObject({ hp: 0, maxHp: 0, combat: { fatigue: 5 } })
    expect(first.last).toMatchObject({ fatigue: 1, receipt: { confirmedDamage: 0 }, fatigueRoll: { groups: [{ sides: 4 }] } })
    const next = fatigueHit(JSON.parse(JSON.stringify(first)) as EnemyExchange)
    expect(next.last?.fatigueRoll).toEqual(first.last?.fatigueRoll)
    expect(next.random).toBe(first.random)
    expect(next.heroes[1]).toMatchObject({ hp: hero.hp, combat: { fatigue: next.last?.fatigue } })
    const protectedHero = fatigueHit(next)
    expect(protectedHero.last?.fatigueRoll).toBeUndefined()
    expect(protectedHero.heroes[2]).toMatchObject({ hp: immune.hp, combat: { fatigue: 0 } })
    expect(protectedHero.encounter.enemies[0].recharges).toEqual([{ action: 'creature-1', die: 8 }])
  })

  it('resolves damage and Fatigue from the same failed Save with separate dice', () => {
    const { board, enemy, hero } = fixture('hag-sea', 0)
    const frightened: GmHero = { ...hero, hp: 40, maxHp: 40, armor: 9, conditions: ['frightened'] }
    const exchange = beginLeagueEnemyExchange(board, [frightened], enemy.id, 1)!
    const key = exchange.queue[0].key
    expect(leagueEnemySave(exchange, key)?.save).toBe('will')
    const hit = resolveNextStrike(exchange)
    expect(hit.last).toMatchObject({ damage: { groups: [{ sides: 8, dice: [expect.any(Array), expect.any(Array), expect.any(Array)] }] },
      fatigueRoll: { groups: [{ sides: 4, dice: [expect.any(Array)] }] } })
    expect(hit.last?.receipt.confirmedDamage).toBe(Math.max(0, hit.last!.receipt.rawDamage! - frightened.armor!))
    expect(hit.heroes[0].combat?.fatigue).toBe(hit.last?.fatigue)
    expect(hit.encounter.enemies[0].dailyUses).toEqual([{ action: 'creature-0', spent: 1 }])
  })

  it('lets a critical secondary Save prevent the status while preserving the original hit', () => {
    const { board, enemy, hero } = fixture('bat-giant')
    const started = beginLeagueEnemyExchange(board, [hero], enemy.id, 62)!
    const key = started.queue[0].key
    const primary = acceptLeagueEnemySave(rollLeagueEnemySave(started, key, 'roll')!, key)!
    const secondary = rollLeagueEnemySave(primary, key, 'roll')!
    expect(secondary.roll?.groups[0].dice).toEqual([[20]])
    const avoided = acceptLeagueEnemySave(secondary, key, 'avoid')!
    const done = applyLeagueEnemyStrike(avoided, key)!
    expect(done.last?.receipt.confirmedDamage).toBe(2)
    expect(done.heroes[0].conditions).toEqual([])
    expect(done.reaction).toBe(hero.id)
  })

  it('uses Luck to cancel Hinder without turning it into Favor', () => {
    const { board, enemy, hero } = fixture('archer')
    const exposed: GmHero = { ...hero, conditions: ['vulnerable'] }
    const started = beginLeagueEnemyExchange(board, [exposed], enemy.id, 1)!
    const key = started.queue[0].key
    expect(leagueEnemySave(started, key)?.edge).toBe('hinder')
    expect(rollLeagueEnemySave(started, key, 'roll')?.roll?.groups[0].edge?.kind).toBe('hinder')
    const improved = rollLeagueEnemySave(started, key, 'favor')!
    expect(improved.roll?.groups[0].edge).toBeUndefined()
    expect(improved.heroes[0].combat?.luck).toBe(1)
  })
})
