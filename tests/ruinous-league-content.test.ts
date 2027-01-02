import { potionBeastForms, randomPotionEntry } from '@vagabond/domain/item-use'
import { angerDie, rolledProfile, timedDrink } from '../apps/web/src/ruinous-league/potion-time'
import { beastArea } from '../apps/web/src/ruinous-league/beast-area'
import { polymorphFormsAt } from '@vagabond/domain/player-creatures'
import { gmHeroActions } from '@vagabond/domain/gm-action-range'
import { summonOptions } from '../apps/web/src/ruinous-league/spell-summon'
import { formAttacks } from '../apps/web/src/ruinous-league/spell-form'
import { leagueCombatHero } from '../apps/web/src/ruinous-league/combat-hero'
import { advancedPlayClass } from './fixtures/class-play'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { expect, it } from 'vitest'
import { classFeaturesAt } from '@vagabond/domain/character'
import { skills } from '@vagabond/domain/choices'
import { actorAttachments } from '@vagabond/domain/gm-grapple'
import { reinforcementBattle, stickyBattle } from './fixtures/league-reinforcements'
import { advanceLeagueBattle, beginLeagueBattle, leagueBattleHeroes } from '../apps/web/src/ruinous-league/combat-round'
import type { LeagueBattle } from '../apps/web/src/ruinous-league/combat-round'
import { leaveEncounter } from '../apps/web/src/ruinous-league/expedition-xp'
import { readLeagueBattle } from '../apps/web/src/ruinous-league/combat-save'
import { leagueEnemySave } from '../apps/web/src/ruinous-league/enemy-defense'
import { newEncounter } from '@vagabond/domain/gm-table'
import { rollQuickDice } from '@vagabond/domain/quick-roll'
import { itemById } from '@vagabond/domain/gear'
import { classes, ancestries, perks } from '@vagabond/rulebook/people'
import { spells } from '@vagabond/rulebook/magic'
import { gmReferenceProfileById } from '@vagabond/rulebook/gm-reference-profiles'
import layouts from '../apps/web/src/ruinous-league/dungeon-layouts.json'
import { validRoomEncounterTable } from '../apps/web/src/ruinous-league/exploration-room-encounters'
import { rollLeagueTreasure } from '../apps/web/src/ruinous-league/exploration-room-treasure'
import { placeLeagueRoomContainer } from '../apps/web/src/ruinous-league/exploration-room-containers'
import { placeLeagueRoomWares } from '../apps/web/src/ruinous-league/exploration-room-wares'
import { rollLeagueTrap } from '../apps/web/src/ruinous-league/exploration-room-traps'
import { validExpeditionStock } from '../apps/web/src/ruinous-league/expedition-stock'
import { placeLeagueEnemy } from '../apps/web/src/ruinous-league/enemy-placement'
import { leagueEnemyActions, leagueSupportsStrike } from '../apps/web/src/ruinous-league/enemy-procedures'
import { xpAccomplishments } from '../apps/web/src/ruinous-league/expedition-xp'
import { combatSpellPath } from '../apps/web/src/ruinous-league/hero-spell'
import { guided } from '../apps/web/src/ruinous-league/spell-guide'
import type { leagueDice } from '../apps/web/src/ruinous-league/league-dice'

const room = { ...newEncounter(1), tokens: [], columns: 12, rows: 12 }
const table = layouts[0].generatedEncounters
if (!validRoomEncounterTable(table)) throw Error('Invalid encounter table')
const roster = new Map<string, { profile: string; goblinRole?: 'warrior' | 'mage' }>()
for (const band of table) {
  for (const entry of band.enemies) roster.set([entry.profile, entry.goblinRole].filter(Boolean).join('/'), entry)
  if (band.finale) for (const profile of [band.finale.profile, ...band.finale.reinforcements ?? []]) roster.set(profile, { profile })
}
roster.set('mimic', { profile: 'mimic' })

function placed(key: string) {
  const { profile, goblinRole } = roster.get(key)!
  return placeLeagueEnemy(room, { ...layouts[0].rooms[0].tokens[0], kind: 'object', symbol: 'door', color: 'ink' }, profile, undefined, goblinRole)!.enemy
}

// Enumerate branches of the real d66 resolver. Remaining rolls are quantities, covered at both extremes.
function dice(faces: number[], high = false, record?: (sides: number) => void): ReturnType<typeof leagueDice> {
  return { state: 1, roll: pool => rollQuickDice(pool, sides => {
    record?.(sides)
    const face = faces.shift() ?? (high ? sides : 1)
    if (face < 1 || face > sides) throw Error('Invalid test face')
    return face
  }) }
}
const d66 = Array.from({ length: 36 }, (_, i) => 11 + 10 * Math.floor(i / 6) + i % 6)
function treasures(id: number) {
  const prefix = [Math.floor(id / 10), id % 10]
  const rolls: number[] = []
  rollLeagueTreasure(dice([...prefix], false, sides => rolls.push(sides)))
  return Array.from({ length: rolls[2] ?? 1 }, (_, index) =>
    [false, true].map(high => rollLeagueTreasure(dice([...prefix, index + 1], high)))).flat()
}
it.each(d66)('resolves every subtable face at %i to coins or serializable, registered stock', id => {
  for (const result of treasures(id)) {
    expect(result.unresolved).toBeUndefined()
    expect(result.coins ?? result.items.length).toBeGreaterThan(0)
    expect(validExpeditionStock(JSON.parse(JSON.stringify(result.items)))).toBe(true)
  }
})
const totals = Array.from({ length: 11 }, (_, i) => i + 2)
const pair = (total: number) => [Math.min(total - 1, 6), Math.max(1, total - 6)]
const container = (total: number, lock = 1) => placeLeagueRoomContainer(room, 'league', dice([lock, ...pair(total)]))!.container
const wares = (total: number, high = false, left = false) => placeLeagueRoomWares(room, 'league', dice(pair(total), high), left)!
it.each(totals)('keeps 2d6 result %i valid for containers, merchants and abandoned stock', total => {
  const box = container(total)
  expect(box.locked).toBe(true)
  expect(container(total, 6).locked).toBeUndefined()
  expect(validExpeditionStock(box.items)).toBe(true)
  expect(box.ambush || box.trap || box.coins || box.items.length).toBeTruthy()
  for (const high of [false, true]) {
    const merchant = wares(total, high).merchant!
    expect(validExpeditionStock(merchant.stock)).toBe(true)
    expect(wares(total, high, true).container!.items).toEqual(merchant.stock)
    expect(merchant.stock.some(item => item.id === 'league-longsword-plus-one')).toBe(total === 12)
  }
})
it.each([...roster.keys()])('places %s from the actual encounter or ambush table', key => {
  const enemy = placed(key)
  expect(enemy.profileId).toBe(roster.get(key)!.profile)
  expect(enemy.hp).toBeGreaterThan(0)
  expect(gmReferenceProfileById.has(enemy.profileId!)).toBe(true)
})

function resume(battle: LeagueBattle) {
  const snapshot = JSON.parse(JSON.stringify(battle))
  const restored = readLeagueBattle(snapshot, battle.heroes, actor => actor as LeagueBattle['heroes'][number])
  expect(restored).toBeDefined()
  return restored!
}

function save(state: LeagueBattle, stat: string) {
  if (state.pending?.kind !== 'defense') throw Error('Expected a defense')
  const { exchange } = state.pending
  const key = exchange.queue[0].key
  expect(leagueEnemySave(exchange, key)?.save).toBe(stat)
  const rolled = advanceLeagueBattle(state, { kind: 'save-roll', key, choice: 'roll' })!
  const accepted = advanceLeagueBattle(resume(rolled), { kind: 'save-accept', key })!
  return advanceLeagueBattle(accepted, { kind: 'save-apply', key }) ?? accepted
}

it.each([...roster.keys()])('has a playable first response to %s at melee and long range', key => {
  const entry = roster.get(key)!
  for (const x of [3, 10]) {
    const { battle } = reinforcementBattle(entry.profile)
    const enemy = battle.encounter.enemies[0]
    enemy.goblinRole = entry.goblinRole
    if (entry.profile === 'dungeonheart') enemy.reinforcementTable = table.at(-1)!.finale!.reinforcements
    battle.encounter.columns = 14
    battle.encounter.tokens.find(token => token.enemyId === enemy.id)!.x = x
    const response = advanceLeagueBattle(battle, { kind: 'end-turn' })!
    expect(response.pending?.kind).not.toBe('context')
    expect(response.phase !== 'enemies' || response.pending?.kind === 'defense').toBe(true)
    resume(response)
  }
})
it('carries a continual Gaze curse across rounds and encounters', () => {
  const party = reinforcementBattle('basilisk')
  const defense = advanceLeagueBattle(party.battle, { kind: 'end-turn' })!
  const result = resume(save(defense, 'fortitude'))
  expect(result.effects[2]).toMatchObject([{ condition: 'incapacitated', name: 'petrification', timing: 'manual' }])
  expect(result.heroes[1].choices.tracking?.hp).toBe(4)
  const after = leaveEncounter({ ...party, battle: { ...result, phase: 'withdrawn' } })!
  expect(after.heroes[1].stoneCurse?.endsCondition).toBe(true)
  const next = beginLeagueBattle(party.battle.encounter, after.heroes, 4)!
  expect(next.effects[2]).toEqual(result.effects[2])
})
it('uses Bite against averted eyes and offers Endure after failing Reflex', () => {
  const { battle } = reinforcementBattle('basilisk')
  for (const token of battle.encounter.tokens) if (token.heroId) token.facing = 'west'
  battle.encounter.tokens.push({ id: 8, name: 'Wall', x: 1, y: 0, height: battle.encounter.rows,
    kind: 'object', symbol: 'wall', terrain: 'wall', color: 'ink' })
  const defense = advanceLeagueBattle(battle, { kind: 'end-turn' })!
  const secondary = save(defense, 'reflex')
  expect(secondary.pending).toMatchObject({ kind: 'defense', exchange: { queue: [{ action: 'creature-1' }] } })
  expect(save(secondary, 'fortitude').lastDefense?.receipt.action).toBe('creature-1')
})
it('engulfs once, debits two d4 on overlap and allows a hindered escape', () => {
  const { battle } = reinforcementBattle('gelatinous-cube')
  const defense = advanceLeagueBattle(battle, { kind: 'end-turn' })!
  const result = resume(save(defense, 'reflex'))
  expect(result.lastBurn?.hits).toEqual([{ hero: 1, damage: 5, cube: [4, 1] }])
  expect(result.heroes[0].choices.tracking?.hp).toBe(2)
  expect(result.effects[1]).toMatchObject([{ restraintSource: { enemy: 1 }, endsCondition: true }])
  const escape = advanceLeagueBattle(result, { kind: 'escape-roll', hero: 1, save: 'fortitude', choice: 'roll' })!
  expect(escape.pending).toMatchObject({ kind: 'escape', check: { groups: [{ edge: { kind: 'hinder' } }] } })
  expect(resume(escape).random).toBe(escape.random)
})

function punch(state: LeagueBattle) {
  const request = { weapon: 'unarmed', skill: 'brawl', source: 'blunt', target: 1 } as const
  const prepared = advanceLeagueBattle(state, { kind: 'weapon', hero: 1, request })!
  const rolled = advanceLeagueBattle(prepared, { kind: 'weapon-roll', choice: 'roll' })!
  const accepted = advanceLeagueBattle(rolled, { kind: 'weapon-accept' })!
  return resume(advanceLeagueBattle(accepted, { kind: 'weapon-apply' })!)
}

it('checks Sticky once after a punch and keeps the bound hero outside the burning footprint', () => {
  const pending = punch(stickyBattle().battle)
  expect(pending.pending).toMatchObject({ kind: 'sticky', hero: 1, enemy: 1 })
  expect(advanceLeagueBattle(pending, { kind: 'end-turn' })).toBeUndefined()
  expect(advanceLeagueBattle(pending, { kind: 'sticky-roll', hero: 2, choice: 'roll' })).toBeUndefined()
  expect(advanceLeagueBattle(pending, { kind: 'sticky-accept', hero: 1 })).toBeUndefined()
  const check = resume(advanceLeagueBattle(pending, { kind: 'sticky-roll', hero: 1, choice: 'roll' })!)
  expect(advanceLeagueBattle(check, { kind: 'sticky-roll', hero: 1, choice: 'roll' })).toBeUndefined()
  const result = resume(advanceLeagueBattle(check, { kind: 'sticky-accept', hero: 1 })!)
  expect(result.effects[1]).toMatchObject([{ restraintSource: { enemy: 1 }, endsCondition: true }])
  expect(result.checkMarks).toContain('failed')
  expect(result.encounter.enemies[0].hp).toBe(15)
  expect(result.encounter.acted?.heroIds).toEqual([1])
  expect(actorAttachments(result.encounter, leagueBattleHeroes(result)).get(1)?.pose).toBe('reach')
  expect(advanceLeagueBattle(result, { kind: 'sticky-accept', hero: 1 })).toBeUndefined()
  const reroll = resume(advanceLeagueBattle(check, { kind: 'sticky-roll', hero: 1, choice: 'reroll-d20' })!)
  expect(reroll.heroes[0].choices.tracking?.luck).toBe(3)
  expect(reroll.encounter.enemies[0].hp).toBe(15)
})

it('resumes the interrupted Engulf defense after a held punch and Sticky', () => {
  const held = advanceLeagueBattle(stickyBattle().battle, { kind: 'hold', hero: 1, choice: 'action' })!
  const start = advanceLeagueBattle(held, { kind: 'end-turn' })!
  expect(start.pending).toMatchObject({ kind: 'defense', exchange: { reaction: 1 } })
  const pending = punch(start)
  expect(pending.pending).toMatchObject({ kind: 'sticky', resume: { reaction: 1 } })
  const rolled = resume(advanceLeagueBattle(pending, { kind: 'sticky-roll', hero: 1, choice: 'favor' })!)
  const result = resume(advanceLeagueBattle(rolled, { kind: 'sticky-accept', hero: 1 })!)
  expect(result.pending).toMatchObject({ kind: 'defense', exchange: { random: result.random } })
  expect(result.heroes[0].choices.tracking?.luck).toBe(3)
  expect(result.holds).toEqual([])
})

it('does not stick on a miss or on a killing blow', () => {
  const missed = punch(stickyBattle(21).battle)
  expect(missed.lastAttack?.strike?.hit).toBe(false)
  expect(missed.pending).toBeUndefined()
  const fatal = stickyBattle().battle
  fatal.encounter.enemies[0].hp = 1
  expect(punch(fatal).phase).toBe('victory')
})

it.each(['touch', 'remote'] as const)('checks only physical contact on %s Guide', delivery => {
  const { battle } = reinforcementBattle('gelatinous-cube', 11000)
  const prepared = advanceLeagueBattle(battle, { kind: 'cast', hero: 2, request: {
    spell: 'guide', source: 0, delivery, targets: [1], damageSteps: 0, tap: 0,
  } })!
  const rolled = advanceLeagueBattle(prepared, { kind: 'cast-roll', choice: 'roll' })!
  const accepted = advanceLeagueBattle(rolled, { kind: 'cast-accept' })!
  const result = resume(advanceLeagueBattle(accepted, { kind: 'cast-apply' })!)
  expect(result.lastCast?.guided).toEqual([1])
  if (delivery === 'touch') expect(result.pending).toMatchObject({ kind: 'sticky', hero: 2 })
  else expect(result.pending).toBeUndefined()
})

function castGuide(seed = 11000, focus = true, critical = false) {
  const { battle } = reinforcementBattle('skeleton', seed)
  const enemy = battle.encounter.enemies[0]
  enemy.conditions = ['paralyzed']
  enemy.morale = null
  const prepared = advanceLeagueBattle(battle, { kind: 'cast', hero: 2, request: {
    spell: 'guide', source: 0, delivery: 'touch', targets: [enemy.id], damageSteps: 0, tap: 0, ...(focus && { focus: true }),
  } })!
  const rolled = advanceLeagueBattle(resume(prepared), { kind: 'cast-roll', choice: 'roll' })!
  const accepted = advanceLeagueBattle(resume(rolled), { kind: 'cast-accept', ...(critical && { benefit: 'effect' }) })!
  const result = resume(advanceLeagueBattle(resume(accepted), { kind: 'cast-apply' })!)
  expect(result.lastCast).toMatchObject({ guided: [1], mana: 0 })
  expect(result.encounter.enemies[0].hp).toBe(enemy.hp)
  expect(guided(result.encounter, 1)).toBe(true)
  return result
}
function nextRound(state: LeagueBattle) {
  return resume(advanceLeagueBattle(state, { kind: 'end-turn' })!)
}
it('ends Guide after one round, an early release, or a declined upkeep', () => {
  expect(guided(nextRound(castGuide(11000, false)).encounter, 1)).toBe(false)
  const focused = castGuide()
  const dropped = advanceLeagueBattle(focused, { kind: 'drop-focus', spell: 'guide', hero: 2 })!
  expect(guided(resume(dropped).encounter, 1)).toBe(false)
  const pending = nextRound(focused)
  const declined = advanceLeagueBattle(pending, { kind: 'freeze-upkeep-decline', caster: 2 })!
  expect(guided(resume(declined).encounter, 1)).toBe(false)
  expect(declined.heroes).toEqual(pending.heroes)
  expect(declined.heroes[1].choices.tracking?.mana).toBe(4)
})
it('keeps critical Guide for six rounds with no upkeep', () => {
  let battle = castGuide(15500, true, true)
  for (let i = 6; i > 0; i--) {
    expect(battle.focus).toBeUndefined()
    expect(battle.encounter.enemies[0].effects).toMatchObject([{ remaining: i }])
    battle = nextRound(battle)
  }
  expect(guided(battle.encounter, 1)).toBe(false)
})
it.each([[11000, true], [12900, false], [12000, true]] as const)('pays once to maintain Guide, seed %i', (seed, passes) => {
  const round = nextRound(castGuide(seed))
  const roll = { kind: 'freeze-upkeep-roll', caster: 2, choice: 'roll' } as const
  expect(advanceLeagueBattle(round, { ...roll, damageSteps: 1 })).toBeUndefined()
  const paid = resume(advanceLeagueBattle(round, roll)!)
  expect(paid.heroes[1].choices.tracking?.mana).toBe(3)
  expect(advanceLeagueBattle(paid, roll)).toBeUndefined()
  const crit = seed === 12000
  const accepted = resume(advanceLeagueBattle(paid, { kind: 'freeze-upkeep-accept', caster: 2, ...(crit && { guideCrit: true }) })!)
  expect(accepted.heroes[1].choices.tracking?.mana).toBe(3)
  expect(guided(accepted.encounter, 1)).toBe(passes)
  expect(!!accepted.focus?.[2]).toBe(passes && !crit)
  expect(accepted.pending).toBeUndefined()
  if (crit) expect(accepted.encounter.enemies[0].effects).toMatchObject([{ remaining: 6 }])
})

// Reference level-four Druid with full Mana, unoccupied floor and a legal
// opponent. Exercise the player's Cast request, not just the bestiary.
const beastCatalog = polymorphFormsAt(4, true, 3)
function castBeast(beast: typeof beastCatalog[number]) {
  const hero = { id: 1, choices: { ...advancedPlayClass('druid', 4), name: 'Lia' } }
  hero.choices.tracking = { ...hero.choices.tracking, mana: 8 }
  const encounter = newEncounter(1)
  encounter.columns = encounter.rows = 20
  encounter.heroIds = [1]
  encounter.enemies = [{ id: 4, profileId: 'archer', name: 'Sentry', hp: 18, maxHp: 18, armor: 1, attacks: '', conditions: [], morale: null }]
  encounter.tokens = [
    { id: 1, heroId: 1, x: 8, y: 8, kind: 'hero', name: 'Lia', color: 'green', symbol: 'initials' },
    { id: 2, enemyId: 4, x: 16, y: 8, kind: 'enemy', name: 'Sentry', color: 'red', symbol: 'skull' },
  ]
  const battle = beginLeagueBattle(encounter, [hero], 10492)!
  const prepared = advanceLeagueBattle(battle, { kind: 'cast', hero: 1, request: {
    spell: 'polymorph', source: 0, delivery: 'touch', targets: [1], damageSteps: 0,
    focus: true, effectSteps: Math.max(0, beast.hd - 5), beast: beast.id, tap: 0 } })!
  const changed = advanceLeagueBattle(prepared, { kind: 'cast-apply' })!
  const saved = readLeagueBattle(JSON.parse(JSON.stringify(changed)), changed.heroes, data => data as LeagueBattle['heroes'][number])!
  const strikes = formAttacks(saved.encounter, hero)
  const actions = gmHeroActions(leagueCombatHero(hero), 'touch', saved.encounter.druidForms![0]).filter(a => a.id.startsWith('beast-'))
  return { saved, strikes, actions, area: beastArea(saved.encounter, hero) }
}

it.each(beastCatalog)('casts and restores $id with an available Feral Shift attack', beast => {
  const { saved, strikes, actions, area } = castBeast(beast)
  expect([...strikes.map(a => a.id), ...(area ? [area.id] : [])].sort()).toEqual(actions.map(a => a.id).sort())
  expect(saved.encounter.druidForms?.[0].profileId).toBe(beast.id)
  expect(saved.lastCast?.mana).toBe(Math.max(0, beast.hd - 5))
  expect(saved.secondWeapons?.[1]).toBe('feral-shift')
  expect(strikes.length).toBeGreaterThan(0)
  for (const strike of strikes) expect(actions.some(a => a.id === strike.id)).toBe(true)
  const reverted = advanceLeagueBattle(saved, { kind: 'drop-focus', spell: 'polymorph', hero: 1 })!
  expect(reverted.encounter.druidForms).toBeUndefined()
  expect(reverted.secondWeapons).toBeUndefined()
})

function ledger() {
  const rows: string[] = []
  function row(name: string, ids: string[]) {
    rows.push('| ' + name + ' | ' + ids.length + ' | ' + ids.join(' · ').replaceAll('|', '\\|') + ' |')
  }
  function section(title: string, note: string) {
    rows.push('', '## ' + title, '', note, '', '| Source | Count | IDs or outcomes |', '| --- | ---: | --- |')
  }
  rows.push('# League content register', '', 'Generated by tests/ruinous-league-content.test.ts. Set LEAGUE_REGISTER=write to regenerate. The register is a superset including imported equipment, optional material and conditional unlocks. Counts are per row and overlap. Registration alone leaves selection, resolution and persistence open. See [play evidence](progress.md).')
  section('Builds', 'Creation or copy through eligiblePartyHero, then advancement through level 4. Each class lists the features active at the cap.')
  for (const hero of classes) row(hero.id, classFeaturesAt(hero, 4).map(feature => feature.id))
  for (const ancestry of ancestries) row('Ancestry / ' + ancestry.id, ancestry.features.map(feature => feature.id))
  row('Training', Object.keys(skills))
  row('Perks', perks.map(perk => perk.id))
  section('Spells', 'Grouped by combat picker path. Damage alone leaves non-damage effects open. Knock and Mute target doors in LeagueKnock. See the Mute cases in the combat round suite and probe-mute-final9. Mute also blocks creature replies and echolocation in combat.')
  const spellGroups = Map.groupBy(spells, spell => combatSpellPath(spell)
    ?? (spell.id === 'knock' || spell.id === 'mute' ? 'Exploration' : 'Missing combat path'))
  expect(spellGroups.get('Missing combat path')?.map(s => s.id) ?? []).toEqual([])
  for (const [label, group] of spellGroups) row(label, group.map(spell => spell.id))
  section('Beast and Raise', 'summonPlan, orderBeing and syncSummons. The spell suite exercises placement, a first command, strike and reload by profile at an assumed HD budget, separate from Cast Max. Two bees share an order, a goblin rises from eligible remains. Probe journals probe-beast-orders9, probe-enemy-bee9 and probe-raise9.')
  const pack = summonOptions(newEncounter(1), 'beast')
  for (const [hd, entries] of Map.groupBy(pack, b => b.hd)) row(hd + ' HD', entries.map(b => b.key))
  section('Polymorph', 'Druid level 4, Cast Max 3. Selection, payment, reload, dismissal and at least one attack checked per form in ruinous-league-content.test.ts. Enemy first response and restoration checked in ruinous-league-spell.test.ts. The actions list compares GM IDs with formAttacks and beastArea. A listed action still needs separate checks for secondary effects. See probe-druid-tongue-fixed9, probe-centipede9, probe-morph-touch9 and probe-badger-after9 for live examples.')
  const missing: string[] = []
  for (const [hd, entries] of Map.groupBy(beastCatalog, p => p.hd)) row(hd + ' HD', entries.map(p => p.id))
  const moves = new Map<string, string[]>()
  for (const beast of beastCatalog) {
    const { actions, strikes, area } = castBeast(beast)
    for (const action of actions) {
      const match = strikes.find(s => s.id === action.id)
      if (area?.id === action.id) moves.set('Area', [...moves.get('Area') ?? [], action.id])
      else if (!match) missing.push(action.id)
      else {
        const name = match.steps ? 'Combo' : match.move ?? 'Strike'
        moves.set(name, [...moves.get(name) ?? [], action.id])
      }
    }
  }
  for (const [move, ids] of moves) row(move, ids)
  if (missing.length) row('Missing player attack', missing)
  section('Encounters', 'Enemy placement exercised for every row including reinforcements and mimic. ? marks an action requiring separate handling outside leagueSupportsStrike. Traits come from profile text and need independent review.')
  for (const [key, { profile }] of roster) {
    const actions = leagueEnemyActions(placed(key)).filter(action => action.id !== 'manual')
    const facts = gmReferenceProfileById.get(profile)!
    row(key, actions.map(action => action.names[1] + (leagueSupportsStrike(action) ? '' : ' ?')))
    const traits = facts.actions.slice(facts.actions.indexOf('ABILITIES') < 0 ? facts.actions.length : facts.actions.indexOf('ABILITIES') + 1)
      .filter(line => /^[A-Za-z -]+:/.test(line)).map(line => line.split(':')[0])
    if (traits.length) row(key + ' traits', traits)
  }
  section('Generation', 'exploration.ts dispatches room events. Tests exercise every d66 subtable face and both extremes of quantity dice. Wares below show the minimum extra random roll when applicable.')
  row('Doors', ['open', 'closed', 'locked', 'exterior'])
  row('Events', ['2–4 trap', '5–7 distracted', '8–9 merchant', '10 respite', '11 container', '12 abandoned', 'salvage'])
  row('Hazards', [1, 2, 3, 4].map(face => JSON.stringify(rollLeagueTrap(dice([face])))))
  for (const total of totals) {
    const box = container(total)
    row('Container ' + total, [box.ambush, box.trap && 'trap', box.coins && 'coins', ...box.items.map(item => item.id), total === 5 && 'd66'].filter(Boolean) as string[])
    row('Wares ' + total, [...wares(total).merchant!.stock.map(item => item.id), ...total >= 6 ? ['d4 × d66'] : []])
  }
  for (const id of d66) row('d66 ' + id, [...new Set(treasures(id).map(result => result.coins ? 'coins' : result.items.map(item => item.id).join(' + ')))])
  section('Drinking and transformation', 'Acquisition through inventory, trade or crafting. LeagueRecovery previews carried counts and costs. drinkLeagueRecovery spends one copy, useWindow checks the Action or Deft Hands Move in combat. party-save, combat-save, finishRound and advancePotionTime govern reload and expiry. See ruinous-league-potions.test.ts, equipment-integration.test.ts, ruinous-league-party.spec.ts and the targeted journal entries in progress.md. Open means no drinking handler confirmed.')
  const drinks = [...itemById.keys()].filter(id => id.startsWith('potion-'))
  for (const [source, entries] of Map.groupBy(drinks, id =>
    angerDie(id) ? 'tickAnger · probe-anger9'
    : id.startsWith('potion-healing-') || id.startsWith('potion-mana-') ? 'recoveryPotion · run-08 and recovery browser cases'
    : id.startsWith('potion-regeneration-') ? 'tickLeagueRegeneration · regeneration browser case'
    : !timedDrink(id) ? 'Open'
    : id === 'potion-polymorph' ? 'projectPotionForms · probe-shape-horse-ready9'
    : id === 'potion-gaseous-form' ? 'shedEquipment · phase movement, attack immunity and recovery'
    : id === 'potion-levitation' ? 'altitudePlan · probe-lift-compact9'
    : id.startsWith('potion-control-') ? 'tryControl · Will, Focus and orders'
    : id === 'potion-clairvoyance' || id === 'potion-clairaudience' ? 'linkSense · vision and hearing'
    : id === 'potion-esp' ? 'focusedSight · telepathy, invisibility and fog'
    : id === 'potion-invisibility' ? 'revealPotionUser · probe-hide-ready9'
    : id === 'potion-flying' ? 'leagueParticipantMovement · probe-fly-ready9'
    : id.endsWith('-resistance') || id === 'potion-freedom' ? 'leagueCombatHero · eel browser cases'
    : ['potion-giant-strength', 'potion-growth', 'potion-diminution'].includes(id) ? 'potionAttackDamage · probe-size-ready9'
    : 'trackedStatistics · probe-tonic9')) row(source, entries)
  row('Deliberate choice · test per Beast plus two Dog sizes', potionBeastForms.map(b => b.id))
  for (const [source, faces] of Map.groupBy(d66, face => rolledProfile(face) ? 'Automatic profile' :
    face === 32 || face === 56 ? 'Choose variant' : 'No unique profile · player selects a bestiary entry')) {
    row(source, faces.map(face => face + ' ' + randomPotionEntry(face)!.result[1] + (rolledProfile(face) ? ' → ' + rolledProfile(face) : '')))
  }
  section('Stock and outcomes', 'itemById includes special adventure IDs and all permanent +1 weapon variants. Town preparation and dungeon trading have separate stock.')
  for (const [category, entries] of Map.groupBy([...itemById.values()], item => item.id.startsWith('league-') ? 'League' : item.category))
    row(category, entries.map(item => item.id))
  row('Services', ['buy', 'sell', 'craft', 'study', 'lodging', 'rest', 'trade', 'transfer'])
  row('XP', [...xpAccomplishments])
  row('Returns', ['extraction', 'partial retreat', 'defeat', 'collapse', 'final victory and return'])
  return rows.join('\n') + '\n'
}
it('tracks the current content register', () => {
  const file = 'docs/ruinous-league/content.md'
  const output = ledger()
  if (process.env.LEAGUE_REGISTER === 'write') writeFileSync(file, output)
  expect(existsSync(file), 'The release tree must retain the League content register at ' + file).toBe(true)
  expect(readFileSync(file, 'utf8').replaceAll('\r\n', '\n')).toBe(output)
})
