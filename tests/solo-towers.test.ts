import { expect, it } from 'vitest'
import sample from '../docs/example-hazel.json' with { type: 'json' }
import locations from '../docs/solo/icemark-locations.json' with { type: 'json' }
import { readCharacterBackup } from '@vagabond/domain/backup'
import { newEncounter } from '@vagabond/domain/gm-table'
import { advance, available, initialState } from '../apps/web/src/solo/engine'
import type { Command, SoloState } from '../apps/web/src/solo/engine'
import { icemarkLocationHex, icemarkSiteEventKind, isOutdoorIcemarkHex } from '../apps/web/src/solo/icemark-world'
import { hasTowerBlessing, towerEntryBlocked, towerEvent } from '../apps/web/src/solo/icemark-towers'
import { applyJourneyEffect, journeyEffect } from '../apps/web/src/solo/journey'
import { decodeCommand, replay } from '../apps/web/src/solo/library'
import { attackDamage, isTowerBlessedWeapon, prepareAttack } from '../apps/web/src/solo/hero-attack'
import { canTakeHeroAction, swiftTurnDue } from '../apps/web/src/solo/opposition'
import { movementAllowance, movementRules } from '../apps/web/src/solo/combat-movement'

const origin = 'hex-35-33'
const tower = 'hex-37-35'
const start: SoloState = { ...replay([{ type: 'startIcemark', site: origin }, { type: 'link', hero: 'hazel' }]), current: tower, minute: 720 }

function play(state: SoloState, ...commands: Command[]) {
  return commands.reduce((next, command) => {
    const updated = advance(next, command)
    if (!updated) throw Error('Rejected command ' + JSON.stringify(command))
    return updated
  }, state)
}

function visit(face: number) {
  return play(start, { type: 'begin', id: 'towerVisit' }, { type: 'siteArrival', key: 'tower-visit', face })
}

it('registers the verified Tower glyphs and keeps Tarilane a special dungeon', () => {
  expect(new Set(locations.mappedTowers).size).toBe(128)
  expect(locations.mappedTowers.every(hex => icemarkSiteEventKind('hex-' + hex.replace(':', '-')) === 'tower')).toBe(true)
  expect(icemarkSiteEventKind('hex-11-22')).toBeUndefined()
  expect(isOutdoorIcemarkHex(icemarkLocationHex(tower)!)).toBe(true)
})

it('resolves all ten faces and retains the distinct cutoff for each blessing', () => {
  for (const face of [1, 2, 3, 4]) {
    expect(towerEvent(face, 720)).toEqual({ blessing: undefined, until: 1440 })
    const outside = visit(face)
    expect(towerEntryBlocked(outside)).toBe(true)
    expect(towerEntryBlocked(outside, 'hex-46-19')).toBe(false)
    expect(available(outside)).not.toContain('towerVisit')
    expect(available({ ...outside, minute: 1440 })).toContain('towerVisit')
  }
  const blessings = ['sustenance', 'firstStrike', 'healer', 'pathfinder', 'shelter', 'blades'] as const
  for (const [index, blessing] of blessings.entries()) {
    const inside = visit(index + 5)
    const cutoff = index === 0 ? 1440 : 2880
    expect(inside.tower).toMatchObject({ inside: tower, blessings: { [blessing]: cutoff } })
    expect(inside.journal.at(-1)?.detail?.[0]).toMatch(/\w/)
    expect(available(inside)).toEqual(['rest', 'towerLeave', 'free'])
    const outside = play(inside, { type: 'begin', id: 'towerLeave' }, { type: 'confirm' })
    expect(outside.minute).toBe(1080)
    expect(hasTowerBlessing({ ...outside, minute: cutoff - 1 }, blessing)).toBe(true)
    expect(hasTowerBlessing({ ...outside, minute: cutoff }, blessing)).toBe(false)
  }
  expect(decodeCommand({ type: 'siteArrival', key: 'tower', face: 10 })).toBeDefined()
  expect(decodeCommand({ type: 'siteArrival', key: 'tower', face: 11 })).toBeUndefined()
})

it('applies Sustenance to a managed camp without consuming the sheet’s rations', () => {
  const parsed = readCharacterBackup(JSON.stringify(sample))
  if (!('backup' in parsed)) throw Error('Invalid character fixture')
  const choices = { ...parsed.backup.state, tracking: { hp: 1 } }
  const camp = play(visit(5), { type: 'begin', id: 'rest', managedJourney: true })
  const effect = journeyEffect(camp, choices, 'hazel')
  expect(effect).toMatchObject({ food: 'tower', result: 'recover' })
  const review = { key: 'camp-tower', effects: [effect] }
  const updated = applyJourneyEffect(camp, choices, effect, review)!
  expect(updated.gear).toEqual(choices.gear)
  expect(applyJourneyEffect(camp, updated, effect, review)).toBe(updated)
  const ended = play(camp, { type: 'journeyReview', review }, { type: 'confirm' })
  expect(ended.journey?.hazel).toMatchObject({ fedDay: 0 })
  const expired = { ...camp, minute: 1440 }
  expect(journeyEffect(expired, choices, 'hazel').food).not.toBe('tower')
  expect(advance(expired, { type: 'journeyReview', review })).toBeUndefined()
})

const opening = play(initialState(), { type: 'link', hero: 'hazel' }, { type: 'begin', id: 'settle' },
  { type: 'roll', face: 1 }, { type: 'confirm' },
  { type: 'begin', id: 'travel', target: 'crossing', navigator: 'hazel', speed: 35, pace: 'normal' }, { type: 'confirm' },
  { type: 'begin', id: 'checkTravel' }, { type: 'rollPool', faces: [1, 2] }, { type: 'confirm' },
  { type: 'begin', id: 'event', target: 'encounter' }, { type: 'roll', face: 1 })
const board = { ...newEncounter(1), heroIds: [1], time: { round: 1, scene: 0, shift: 0 },
  enemies: [{ id: 1, name: 'Aranha Gigante', profileId: 'spider-giant', hp: 27, maxHp: 27, armor: 1, morale: 8, conditions: [], attacks: '' }] }

it('spends both action and movement when surprised, and skips Detect entirely with First Strike', () => {
  const start: Command = { type: 'beginSurprise', actors: [{ id: 'hazel', difficulty: 10 }] }
  const begun = play(opening, start, { type: 'checkRoll', roll: { kind: 'surprise', actor: 'hazel', difficulty: 10, adjustment: 0, d20: 2 } })
  expect(advance(begun, { type: 'tactical', board })).toBeUndefined()
  const missed = play(begun, { type: 'recordSurprise' }, { type: 'tactical', board }).pending!
  expect(canTakeHeroAction(missed.tactical!, missed.opposition, 1)).toBe(false)
  const movement = { ...movementRules(), speed: 30 }
  expect(movementAllowance(missed.tactical!, missed.movement, 1, movement).remaining).toBe(0)
  const lucky = play(begun, { type: 'luckRoll', key: 'surprise-reroll', face: 17 }, { type: 'luckApply', key: 'surprise-reroll' },
    { type: 'recordSurprise' }, { type: 'tactical', board }).pending!
  expect(canTakeHeroAction(lucky.tactical!, lucky.opposition, 1)).toBe(true)
  expect(movementAllowance(lucky.tactical!, lucky.movement, 1, movement).remaining).toBe(30)
  const blessed = { ...opening, tower: { blessings: { firstStrike: opening.minute + 1 } } }
  expect(advance(blessed, start)).toBeUndefined()
  const swift = { ...board, enemies: board.enemies.map(enemy => ({ ...enemy, profileId: 'frost-hound' })) }
  expect(swiftTurnDue(swift)).toBe(true)
  const first = play(blessed, { type: 'tactical', board: swift }).pending!
  expect(canTakeHeroAction(first.tactical!, first.opposition, 1)).toBe(true)
  expect(swiftTurnDue(first.tactical!, first.opposition)).toBe(false)
})

it('adds one damage to an actual weapon before armor while Blades of Fury is active', () => {
  const parsed = readCharacterBackup(JSON.stringify(sample))
  if (!('backup' in parsed)) throw Error('Invalid character fixture')
  const plan = prepareAttack(board, { actor: 1, target: 1, weapon: 'shortbow-1', alternate: false, skill: 'finesse',
    close: true, circumstance: 'normal', spendLuck: false, relation: 'ordinary', flanked: false, steadyAim: false }, parsed.backup.state)!
  expect(isTowerBlessedWeapon(plan.weapon)).toBe(true)
  expect(isTowerBlessedWeapon('unarmed')).toBe(false)
  const rolled = { key: 'attack-tower', plan, d20: [18], damage: { dice: [[4]], sneak: [] } }
  expect(attackDamage({ ...rolled, plan: { ...plan, towerBlade: true } })).toBe(attackDamage(rolled) + 1)
  const opened = play(opening, { type: 'tactical', board })
  const attack = { ...rolled, damage: undefined, bonus: plan.modifier ? 1 : undefined }
  expect(advance(opened, { type: 'attackCheck', attack: { ...attack, plan: { ...plan, towerBlade: true } } })).toBeUndefined()
  const blessed = { ...opened, tower: { blessings: { blades: opened.minute + 1 } } }
  expect(advance(blessed, { type: 'attackCheck', attack: { ...attack, plan: { ...plan, towerBlade: true } } })).toBeDefined()
})
