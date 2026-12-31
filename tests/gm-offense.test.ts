import { itemById, alchemicalWeapon } from '@vagabond/domain/gear'
import { gmAttackDamageType, gmSpellDamageType } from '@vagabond/domain/gm-hero-combat'
import { spellById } from '@vagabond/domain/abilities'
import {
  gmActionConsequences,
  gmHeroDamageDefense,
  rollGmEnemyDamage,
  newGmResolution,
  prepareGmEnemyDamage,
} from '@vagabond/domain/gm-resolution'
import { changeEnemyHp, removeGmEnemy } from '@vagabond/domain/gm-table'
import { remainsFor } from '@vagabond/domain/gm-remains'
import { expect, it } from 'vitest'
import { gmBackup, readGmBackup } from '@vagabond/domain/gm-table'
import { gmHistoryEntry } from '@vagabond/domain/gm-history'
import { gmCreatureActions, gmHeroActions } from '@vagabond/domain/gm-action-range'
import {
  endSpellFocus,
  planStrike,
  reviewStrike,
  startStrike,
  prepareEnemyStrike,
  type Strike,
  type StrikeTarget,
} from '@vagabond/domain/gm-offense'
import { battleFixture } from './fixtures/gm-battle'
import { planClassReport } from '@vagabond/domain/gm-class-action'

it('reduces only poison damage for Mithridatism and raises Pack Hunter damage dice', () => {
  const { hero } = battleFixture()
  hero.combat!.perks.push('mithridatism')
  expect(gmHeroDamageDefense(hero, undefined, 'poison').defense.reduction).toBe(2)
  expect(gmHeroDamageDefense(hero, undefined, 'fire').defense.reduction).toBe(0)
  const bite = { id: 'bite', names: ['Mordida', 'Bite'] as [string, string], kind: 'melee' as const, procedure: '5 (2d4)' }
  expect(gmActionConsequences(bite, true)).toMatchObject({ average: 7, pool: [{ count: 2, sides: 6 }] })
  expect(gmActionConsequences({ ...bite, procedure: '6 (d12)' }, true).pool)
    .toMatchObject([{ sides: 12, damage: { fixed: 1 } }])
})

it('only grants a reported benefit with the feature and bounds healing by missing HP', () => {
  const {table,hero,encounter} = battleFixture()
  const report = {heroId:hero.id,benefit:'revelator-lay-on-hands' as const,english:true,recipient:hero.id,roll:7}
  expect(planClassReport(table,encounter,report)).toBeUndefined()
  hero.hp = 4
  hero.maxHp = 6
  hero.mana = 1
  hero.combat!.features = [{id:report.benefit,names:['',''],text:['','']}]
  const plan = planClassReport(table,encounter,report)!
  expect(plan.next.heroes[0]).toMatchObject({hp:6,mana:0})
  expect(plan.effects[0].recovered).toBe(2)
  expect(planClassReport(plan.next,encounter,report)).toBeUndefined()
  hero.combat!.features.push({id:'revelator-paragon-s-aura',names:['',''],text:['','']})
  const ally = table.heroes[1]
  ally.conditions = ['blinded', 'paralyzed', 'sickened', 'prone']
  const cleansed = planClassReport(table,encounter,{ ...report, recipient: ally.id })!
  expect(cleansed.next.heroes[1].conditions).toEqual(['prone'])
  hero.combat!.classId = 'bard'
  const performance = planClassReport(table,encounter,{...report,benefit:'resolve'})!
  expect(performance.next.heroes[0].effects?.[0]).toMatchObject({sourceFeature:'resolve',timing:'round'})
  expect(performance.effects[0].cues).toEqual(['resolve'])
})

function combat(id = 'weapon-0', targets = [1]) {
  const f = battleFixture()
  const { hero, table, encounter, session } = f
  const action = gmHeroActions(hero, 'remote').find((a) => a.id === id)!
  const draft = startStrike({ type: 'hero', id: hero.id }, action, 'remote', hero)
  const enemy = (id: number): StrikeTarget => ({ type: 'creature', id, name: encounter.enemies[id - 1].name })
  draft.targets = targets.map(enemy)
  const plan = (s: Strike = draft) => planStrike(table, session.id, encounter, s)
  const preview = (s: Strike = draft) => reviewStrike(encounter, table.heroes, s)!
  return { ...f, plan, preview, draft, enemy }
}

it('tracks the caster of Fade and reveals only the attacker, even on a miss', () => {
  const { table, hero, session, encounter } = battleFixture()
  hero.combat!.spells.push('fade')
  const action = gmHeroActions(hero, 'remote').find(entry => entry.id === 'spell-fade')!
  const cast = startStrike({ type: 'hero', id: hero.id }, action, 'remote', hero)
  cast.targets = table.heroes.slice(0, 2).map(({ id, name }) => ({ type: 'hero', id, name }))
  const hidden = planStrike(table, session.id, encounter, { ...cast, mode: 'effect', outcome: 'pass', concentrate: true })!.next
  expect(hidden.heroes[0].conditions).toContain('invisible')
  expect(hidden.heroes[1].conditions).toContain('invisible')
  expect(readGmBackup(gmBackup(hidden))).toBeTruthy()
  const board = hidden.sessions[0].encounters[0]
  const attack = startStrike(cast.actor, gmHeroActions(hero, 'remote').find(entry => entry.id === 'weapon-0')!, 'remote', hero)
  attack.targets = [{ type: 'creature', id: 1, name: 'Goblin' }]
  const revealed = planStrike(hidden, session.id, board, { ...attack, outcome: 'fail' })!.next
  expect(revealed.heroes[0].conditions).not.toContain('invisible')
  expect(revealed.heroes[1].conditions).toContain('invisible')
  const ended = endSpellFocus(revealed, session.id, revealed.sessions[0].encounters[0], hero.id, 'fade')
  expect(ended.heroes[1].conditions).toEqual(['blinded', 'sickened'])
})

it('removes Charm only when its caster inflicts damage', () => {
  const { table, hero, session, encounter, draft } = combat()
  hero.combat!.spells.push('charm')
  const action = gmHeroActions(hero, 'remote').find(entry => entry.id === 'spell-charm')!
  const cast = startStrike(draft.actor, action, 'remote', hero)
  const critical = planStrike(table, session.id, encounter, { ...cast, targets: draft.targets, mode: 'effect', outcome: 'critical' })!.next
  expect(critical.sessions[0].encounters[0].enemies[0].effects).toMatchObject([{ timing: 'manual', continualCharm: true }])
  const affected = planStrike(table, session.id, encounter, { ...cast, targets: draft.targets, mode: 'effect', outcome: 'pass' })!.next
  const board = affected.sessions[0].encounters[0]
  expect(board.enemies[0].conditions).toContain('charmed')
  const strike = (damage: number) => planStrike(affected, session.id, board, { ...draft, outcome: 'pass',
    targets: [{ ...draft.targets[0], damage }] })!.next.sessions[0].encounters[0].enemies[0]
  expect(strike(0).conditions).toContain('charmed')
  expect(strike(5).conditions).not.toContain('charmed')
})

it('keeps a surviving recipient separate even when the first hit of the same type is lethal', () => {
  const {encounter,draft,plan} = combat('spell-missile',[1,2])
  encounter.enemies[0].hp = 1
  encounter.enemies[1].profileId = encounter.enemies[0].profileId
  draft.mode = 'both'
  draft.damageSteps = 1
  draft.targets.forEach(target => { target.damage = 4; target.bolts = 1 })
  const hit = plan()!
  expect(hit.effects.map(effect => effect.targets)).toEqual([[2],[3]])
  expect(hit.effects[0].cues).toContain('defeat')
  expect(hit.effects[1].cues ?? []).not.toContain('defeat')
})

it('requires an equipped Imbue and discounts only the first reported Surge per round', () => {
  const {hero,draft,plan,encounter,session} = combat('spell-burn')
  hero.combat!.classId = 'magus'
  draft.delivery = 'imbue'
  draft.mode = 'damage'
  draft.outcome = 'pass'
  draft.parts = [{type:'fire',raw:4}]
  draft.arcaneSurge = true
  expect(plan()).toBeUndefined()
  hero.combat!.loadout = {right:'weapon:sword|1|1h'}
  hero.combat!.weaponMagic = [{weapon:'sword-1',spell:'burn'}]
  const normal = plan({...draft,arcaneSurge:false})!
  const surge = plan()!
  expect(surge.next.heroes[0].mana).toBe(normal.next.heroes[0].mana! + 1)
  expect(surge.effects[0].cues).toContain('magus-arcane-surge')
  expect(planStrike(surge.next,session.id,surge.next.sessions[0].encounters[0],draft)).toBeUndefined()
  expect(encounter.tokens[0].surgeRound).toBeUndefined()
})

it('commits Quickening once with its own cast maximum and movement cost', () => {
  const {hero,draft,plan,encounter,session} = combat('spell-burn')
  hero.combat!.classId = 'sorcerer'
  hero.level = 10
  draft.delivery = 'touch'
  draft.mode = 'damage'
  draft.outcome = 'pass'
  draft.parts = [{type:'fire',raw:4}]
  draft.quickening = true
  encounter.tokens[0].movement = {enabled:true,extra:0,spent:1,traveled:1}
  expect(plan()).toBeUndefined()
  encounter.tokens[0].movement.spent = 0
  const quick = plan()!
  expect(quick.effects[0].cues).toContain('sorcerer-quickening')
  expect(planStrike(quick.next,session.id,quick.next.sessions[0].encounters[0],draft)).toBeUndefined()
})

it('requires a reported Favor hit with a qualifying weapon and consumes Sneak Attack once', () => {
  const { hero, draft, plan, encounter } = combat()
  draft.roll = 11
  draft.parts = [{type:'slash',raw:8}]
  hero.combat!.sneakDice = 2
  hero.combat!.attacks[0].sneak = true
  expect(plan()!.effects[0].cues).not.toContain('sneak-attack')
  draft.favorSneak = true
  const result = plan()!
  expect(result.effects[0].cues).toEqual(['sneak-attack'])
  expect(result.next.sessions[0].encounters[0].enemies[0].hp).toBe(1)
  encounter.tokens[0].sneakSpent = true
  expect(plan()).toBeUndefined()
})

it('replaces the Hunter mark on a committed attack and clears it on target removal', () => {
  const {hero, draft, plan, encounter} = combat()
  hero.combat!.hunter = true
  encounter.tokens[0].markedEnemy = 2
  draft.mark = true
  draft.roll = 11
  draft.parts[0].raw = 4
  const result = plan()!
  expect(result.effects[0].cues).toContain('hunters-mark')
  expect(readGmBackup(gmBackup(result.next))).toBeTruthy()
  const board = result.next.sessions[0].encounters[0]
  expect(board.tokens[0].markedEnemy).toBe(1)
  expect(removeGmEnemy(board,1).tokens[0].markedEnemy).toBeUndefined()
})

it('requires a check and reported weapon total, and binds the transaction to its snapshot', () => {
  const { table, plan, draft, preview, creature } = combat()
  expect(readGmBackup(gmBackup(table))).toBeTruthy()
  expect(plan()).toBeUndefined()
  draft.roll = 11
  draft.targets[0].final = 5
  expect(plan()).toBeUndefined()
  draft.parts = [{ type: 'slash', raw: 8 }]
  expect(preview().results[0].next).toBe(4)
  expect(plan()!.effects[0].cues).toBeUndefined()
  draft.targets[0].final = undefined
  const p = plan()!
  expect(p.apply(table).sessions[0].encounters[0].enemies[0].hp).toBe(3)
  expect(p.apply(p.next)).toBe(p.next)
  const changed = { ...table }
  expect(p.apply(changed)).toBe(changed)
  expect(creature.hp).toBe(9)
  expect(p.effects).toEqual([{ attacker: 1, targets: [2], result: 'damage', damageType: 'slash', cues: ['armor'] }])
  draft.targets.push(draft.targets[0])
  expect(plan()).toBeUndefined()
})
it('does not request damage for a miss or an immune target, and requires a reported weakness die', () => {
  const { draft, preview, plan, creature } = combat()
  draft.roll = 4
  expect(plan()?.effects[0].result).toBe('miss')
  creature.profileId = 'skeleton'
  draft.outcome = 'pass'
  draft.parts = [{ type: 'slash' }]
  expect(plan()?.effects[0].result).toBe('immune')
  draft.parts = [{ type: 'blunt', raw: 3 }]
  expect(plan()).toBeUndefined()
  draft.parts[0].weak = 2
  expect(preview().results[0]).toMatchObject({ next: 4, result: 'weak', shield: 0 })
})
it('applies armor once across parts, includes piercing and accounts for frightened dice', () => {
  const { hero, draft, preview } = combat()
  draft.parts = [
    { type: 'blunt', raw: 6, dice: 2 },
    { type: 'cold', raw: 4 },
  ]
  draft.piercing = 1
  draft.roll = 12
  hero.conditions = ['frightened']
  expect(preview().results[0]).toMatchObject({ damage: 3, shield: 1, next: 6 })
})
it('resolves mixed outcomes with a single cast, caps absorption and undoes the entire operation', () => {
  const { table, plan, preview, draft, session, encounter } = combat('spell-burn', [1, 2, 3, 4])
  draft.mode = 'both'
  draft.delivery = 'sphere'
  draft.roll = 15
  draft.parts[0].raw = 7
  expect(plan()).toBeUndefined()
  draft.parts[0].weak = 3
  const review = preview()
  expect(review.results.map((r) => [r.result, r.next, r.condition])).toEqual([
    ['damage', 4, 'burning'],
    ['immune', 9, undefined],
    ['absorb', 16, undefined],
    ['weak', 0, 'burning'],
  ])
  const { next, effects } = plan()!
  expect(next.heroes[0].mana).toBe(7)
  expect(next.sessions[0].encounters[0].time).toEqual(encounter.time)
  expect(effects).toHaveLength(4)
  expect(readGmBackup(gmBackup(next))).toBeTruthy()
  const entry = gmHistoryEntry(session.id + ':' + encounter.id, 'cast', table, next)
  expect(entry.undo(next)).toEqual(table)
  expect(entry.redo(table)).toEqual(next)
  draft.roll = 10
  expect(preview().results[2].result).toBe('miss')
  draft.roll = 2
  draft.parts[0].raw = undefined
  const failed = plan()!
  expect(failed.next.heroes[0].mana).toBe(7)
  expect(failed.next.sessions[0].encounters[0].enemies).toEqual(encounter.enemies)
  expect(failed.effects).toEqual([{ attacker: 1, targets: [2, 3, 4, 5], result: 'miss', damageType: 'fire', visual: 'burn', mode:'both', method:draft.delivery }])
})
it('prices remote casts and refuses insufficient Mana and unknown spells', () => {
  const { hero, preview, draft, plan } = combat('spell-zap', [1, 2, 3])
  draft.damageSteps = 1
  draft.roll = 1
  // A level four wizard has one point of Sculpt.
  expect(preview().mana).toBe(2)
  hero.mana = 1
  expect(plan()).toBeUndefined()
  hero.combat!.spells = []
  expect(plan()).toBeUndefined()
})
it('rejects healing upcasts for Cure, removes only cured conditions and records temporary immunity', () => {
  const { draft, plan, ally } = combat('spell-cure', [])
  draft.targets = [{ type: 'hero', id: ally.id, name: ally.name }]
  draft.effectSteps = 1
  expect(plan()).toBeUndefined()
  draft.effectSteps = 0
  const next = plan()!.next
  expect(next.heroes[0].mana).toBe(10)
  expect(next.heroes[1]).toMatchObject({
    conditions: [],
    hp: 3,
    effects: [{ immunities: ['blinded', 'sickened'], remaining: 1 }],
  })
  expect(readGmBackup(gmBackup(next))).toBeTruthy()
})
it('applies an enemy spell only after each defense, respecting the GM amount and daily use', () => {
  const { encounter, hero, ally, plan, preview } = combat()
  const mage = encounter.enemies[4]
  const s = startStrike({ type: 'creature', id: mage.id }, gmCreatureActions(mage)[0], 'remote')
  s.targets = [hero, ally].map((h) => ({ type: 'hero', id: h.id, name: h.name }))
  s.parts[0].raw = 6
  s.targets[0].roll = 1
  expect(plan(s)).toBeUndefined()
  s.targets[1].outcome = 'pass'
  expect(preview(s).results.map((r) => r.next)).toEqual([4, 3])
  const p = plan(s)!
  expect(p.next.sessions[0].encounters[0].enemies[4].dailyUses?.[0].spent).toBe(1)
  expect(p.effects[0].damageType).toBe('fire')
  expect(p.next.heroes[0].effects?.[0].die).toBe(6)
  expect(readGmBackup(gmBackup(p.next))).toBeTruthy()
})
it('preserves zombie HP floor until sunlight or a critical and automatically leaves remains on a lethal hit', () => {
  const { draft, creature, preview, plan } = combat()
  creature.profileId = 'zombie'
  draft.parts = [{ type: 'pierce', raw: 22 }]
  draft.roll = 14
  expect(preview().results[0].next).toBe(1)
  draft.roll = 19
  expect(preview().results[0].next).toBe(0)
  expect(plan()!.next.sessions[0].encounters[0].enemies[0].remains).toBe('natural')
})
it('includes the weapon bonus once, supports a GM adjustment and preserves hero ownership', () => {
  const { draft, hero, preview, plan } = combat()
  const weapon = hero.combat!.attacks[0]
  weapon.bonus = 2
  weapon.piercing = 1
  const s = startStrike(draft.actor, draft.action, 'remote', hero)
  s.roll = 14
  s.parts = [{ type: 'slash', raw: 4 }]
  s.targets = draft.targets
  expect(preview(s).results[0].damage).toBe(5)
  s.bonus = 0
  expect(preview(s).results[0].damage).toBe(3)
  expect(plan(s)?.next.heroes[0].cloudHeroId).toBe(hero.cloudHeroId)
})
it('requires a separate reported amount per missile and enough purchased dice', () => {
  const { draft, plan, preview } = combat('spell-missile', [1, 2])
  draft.mode = 'both'
  draft.parts[0].raw = 6
  expect(plan()).toBeUndefined()
  draft.damageSteps = 1
  expect(plan()).toBeUndefined()
  draft.targets[0].damage = 3
  draft.targets[1].damage = 4
  expect(preview().results.map((r) => r.next)).toEqual([8, 7])
  // Sculpt Spell covers the additional Remote target. The die and the effect each cost 1.
  expect(plan()?.next.heroes[0].mana).toBe(8)
  expect(plan()?.effects).toMatchObject([{targets:[2,3],bolts:1}])
  draft.damageSteps = 2
  draft.targets[1].bolts = 2
  expect(plan()?.effects).toMatchObject([{targets:[2],bolts:1},{targets:[3],bolts:2}])
  expect(preview().results.map(row => row.next)).toEqual([8,7])
  for (const bolts of [0,1.5,3]) {
    draft.targets[1].bolts = bolts
    expect(plan()).toBeUndefined()
  }
  draft.targets.pop()
  expect(plan()?.effects).toMatchObject([{targets:[2],bolts:3}])
})
it('keeps ongoing effects on the table and applies temporary immunity and resistance', () => {
  const { draft, ally, plan, preview } = combat('spell-zap', [])
  draft.mode = 'both'
  draft.targets = [{ type: 'hero', id: ally.id, name: ally.name }]
  draft.parts[0].raw = 11
  draft.outcome = 'pass'
  ally.combat = {
    attacks: [],
    spells: [],
    perks: [],
    modes: [],
    luck: null,
    fatigue: 0,
    modifiers: [],
    halfDamageType: 'shock',
    damageReduction: { type: 'shock', amount: 2 },
  }
  ally.effects = [{ id: 1, name: 'Shield', timing: 'round', remaining: 1, immunities: ['dazed'] }]
  expect(preview().results[0]).toMatchObject({ condition: undefined, damage: 3, result: 'resist' })
  expect(plan()?.next.heroes[1].conditions).toEqual(ally.conditions)
  ally.effects = []
  draft.criticalEffect = true
  draft.outcome = 'critical'
  expect(plan()?.next.heroes[1].effects?.[0]).toMatchObject({ condition: 'paralyzed', remaining: 1 })
})
it('charges failed casts once even when the Sorcerer pays from HP, and accounts for Quality Assurance', () => {
  const { hero, draft, plan } = combat('spell-freeze')
  hero.combat!.classId = 'sorcerer'
  hero.combat!.perks.push('quality-assurance')
  draft.delivery = 'cone'
  draft.tap = 1
  draft.damageSteps = 2
  draft.roll = 2
  expect(plan()?.next.heroes[0]).toMatchObject({ mana: 8, hp: 7 })
  expect(hero.hp).toBe(8)
})

it('heals Leech from actual HP lost and tracks frostburn independently of the caster', () => {
  const { draft, plan, hero } = combat('spell-zap')
  hero.hp = 3
  hero.combat!.spells.push('leech', 'frostburn')
  const cast = (id: string, raw = 15) => {
    const action = gmHeroActions(hero, 'remote').find((a) => a.id === 'spell-' + id)!
    const s = startStrike(draft.actor, action, 'remote', hero)
    s.targets = draft.targets
    s.mode = 'both'
    s.outcome = 'pass'
    s.parts[0].raw = raw
    return plan(s)!
  }
  expect(cast('leech').next.heroes[0].hp).toBe(7)
  expect(cast('leech').effects[0].drain).toBe('return')
  expect(cast('leech',0).effects[0].drain).toBeUndefined()
  hero.hp = hero.maxHp
  expect(cast('leech').effects[0].drain).toBe('loss')
  const frozen = cast('frostburn').next
  expect(frozen.sessions[0].encounters[0].enemies[0].effects).toMatchObject([
    { condition: 'burning', die: 4 },
    { speedPenalty: 10 },
  ])
  expect(readGmBackup(gmBackup(frozen))).toBeTruthy()
})

it('infers types for the whole weapon and damaging spell catalog and lets the GM override a thrown weapon', () => {
  for (const item of itemById.values()) {
    if (item.weapon || alchemicalWeapon(item))
      expect(gmAttackDamageType([item.name, item.original]), item.id).toBeDefined()
  }
  for (const spell of spellById.values()) {
    if (spell.damageBase) expect(gmSpellDamageType(spell.id), spell.id).toBeDefined()
  }
  const { hero, draft, plan } = combat()
  hero.combat!.attacks[0] = { names: ['Adaga', 'Dagger'], range: 5, damage: 'd4', thrown: true }
  const thrown = gmHeroActions(hero, 'remote').find((a) => a.id === 'throw-0')!
  const strike = startStrike(draft.actor, thrown, 'remote', hero)
  expect(strike.parts[0].type).toBe('pierce')
  strike.targets = draft.targets
  strike.outcome = 'pass'
  strike.parts[0] = { type: 'cold', raw: 12 }
  expect(plan(strike)?.effects[0].damageType).toBe('cold')
  expect(gmAttackDamageType(['Incomum', 'Unknown'])).toBeUndefined()
})

it('rolls enemy damage only when needed and keeps a manual override, including zero', () => {
  const { hero, creature, encounter, table, draft } = combat()
  const action = gmCreatureActions({ ...creature, profileId: 'leech-giant' })[0]
  expect(gmActionConsequences(action).damageType).toBe('pierce')
  const target = { type: 'hero' as const, id: hero.id, name: hero.name, participant: hero }
  const pending = newGmResolution(action, 'drain')
  expect(prepareGmEnemyDamage(pending, action, creature, target).rawDamage).toBeUndefined()
  expect(prepareGmEnemyDamage({ ...pending, outcome: 'pass' }, action, creature, target).rawDamage).toBeUndefined()
  const hit = prepareGmEnemyDamage({ ...pending, outcome: 'fail' }, action, creature, target)
  expect(hit.rawDamage).toBeGreaterThanOrEqual(1)
  expect(hit.rawDamage).toBeLessThanOrEqual(4)
  expect(prepareGmEnemyDamage({ ...hit, armor: 2 }, action, creature, target, hit).rawDamage).toBe(hit.rawDamage)
  expect(prepareGmEnemyDamage({ ...hit, rawDamage: 0 }, action, creature, target, hit).rawDamage).toBe(0)
  expect(
    prepareGmEnemyDamage({ ...pending }, { ...action, alwaysHits: true }, creature, target).rawDamage,
  ).toBeDefined()
  expect(rollGmEnemyDamage({ ...action, procedure: '7 (2d4! + 2)' }, false, () => 2)).toBe(6)
  expect(rollGmEnemyDamage({ ...action, procedure: '7 (2d4! + 2)' }, true, () => 2)).toBe(2)
  expect(prepareEnemyStrike(encounter, table.heroes, { ...draft, outcome: 'pass' }).parts[0].raw).toBeUndefined()
})

it('chooses the final damaging component for each creature and handles healing and manual HP loss', () => {
  const { draft, plan, creature, encounter } = combat()
  draft.outcome = 'pass'
  for (const [type, style] of [
    ['fire', 'fire'],
    ['cold', 'cold'],
    ['acid', 'acid'],
    ['blunt', 'natural'],
    ['shock', 'natural'],
  ] as const) {
    draft.parts = [
      { type: 'slash', raw: 4 },
      { type, raw: 12 },
      { type: 'fire', raw: 0 },
    ]
    const board = plan()!.next.sessions[0].encounters[0]
    expect(board.enemies[0].remains).toBe(style)
    expect(changeEnemyHp(board, creature.id, 1).enemies[0].remains).toBeUndefined()
  }
  draft.targets[0].defense = 'immune'
  draft.parts = [
    { type: 'cold', raw: 16 },
    { type: 'fire', raw: 12 },
  ]
  expect(remainsFor(plan()!.next.sessions[0].encounters[0].enemies[0])).toBe('ash')
  draft.outcome = 'fail'
  expect(plan()!.next.sessions[0].encounters[0].enemies[0].remains).toBeUndefined()
  expect(changeEnemyHp(encounter, creature.id, -9).enemies[0].remains).toBe('natural')
  expect(creature.hp).toBe(9)
})
