import { describe, expect, it } from 'vitest'
import { deriveCharacter } from '@vagabond/domain/character'
import type { Decisions } from '@vagabond/domain/choices'
import { linkedToken, newEncounter, placeParticipant } from '@vagabond/domain/gm-table'
import { advance, initialState } from '../apps/web/src/solo/engine'
import type { Command, SoloState } from '../apps/web/src/solo/engine'
import { applyAttackToBoard, attackDamage, prepareAttack, validAttackDamage } from '../apps/web/src/solo/hero-attack'
import type { AttackCheck, AttackSelection } from '../apps/web/src/solo/hero-attack'
import { decodeCommand } from '../apps/web/src/solo/library'
import { castResources, newCastDraft, prepareCast } from '../apps/web/src/solo/spell-cast'
import { initialOpposition, knowsSwordSorcery } from '../apps/web/src/solo/opposition'
import { combatTerrain, tokenMovementRules } from '../apps/web/src/solo/combat-movement'
import { addRoundWards, blinkSpellActive, wardedCombatants } from '../apps/web/src/solo/spell-focus'
import { payWardReactions } from '../apps/web/src/solo/ward-reaction'
import type { WardReactionCommand } from '../apps/web/src/solo/ward-reaction'
import { activeImbues, canChangeImbueWithMove, canKeepImbue, canPrepareImbue, imbueWeapons, payImbue, planImbue, usedArcaneSurge } from '../apps/web/src/solo/weapon-imbue'
import type { ImbueOptions, WeaponImbue } from '../apps/web/src/solo/weapon-imbue'
import { advancedPlayClass } from './fixtures/class-play'

const knight: Decisions = { ...advancedPlayClass('magus', 6), name: 'Iria', pack: 'knight', clothing: '',
  weapons: [{ item: 'longsword', copy: 1, grip: '1h' }],
  tracking: { hp: 4, mana: 5, luck: 4 } }
const sheet = deriveCharacter(knight)
const resources = castResources(sheet, knight)
const board = { ...newEncounter(1), heroIds: [1, 2], time: { round: 1, scene: 0, shift: 0 },
  enemies: [{ id: 1, name: 'Alvo', armor: 3, hp: 20, maxHp: 20, morale: 6, attacks: '', conditions: [] }] }
const target = board.enemies[0]!
const battle: SoloState = { ...initialState(), party: ['iria', 'hazel'], pending: { id: 'event', target: 'encounter', face: 2, tactical: board } }
const prepared: WeaponImbue = { key: 'imbue-a', caster: 'iria', wielder: 'iria', weapon: 'longsword-1', spell: 'burn', round: 1, continual: true }
const release: ImbueOptions = { mode: 'both', damage: 0, effect: 0, push: 0, hpPayment: 0 }
const melee: AttackSelection = { actor: 1, target: 1, weapon: 'longsword-1', alternate: false, skill: 'melee',
  circumstance: 'normal', spendLuck: false, close: true, relation: 'ordinary', flanked: false, steadyAim: false }

describe('Imbuir no tabuleiro', () => {
  it('Dominação imbuída exige DV inferior e produz ordens após acertar a criatura', () => {
    const choices = { ...knight, spells: { ...knight.spells, 'class-2': 'control' } }
    const caster = deriveCharacter(choices)
    const control = { ...prepared, spell: 'control' }
    const near = { ...board, enemies: [{ ...target, profileId: 'spider-giant' }] }
    const victim = near.enemies[0]!
    const placed = placeParticipant(placeParticipant(near, { type: 'hero', id: 1 }, 0, 0), { type: 'creature', id: 1 }, 1, 0)
    const input = (effect: number) => ({ source: control.key, release: { ...release, mode: 'effect' as const, effect } })
    expect(planImbue(control, input(0), caster, resources, victim, false)).toBeUndefined()
    const imbue = planImbue(control, input(1), caster, resources, victim, false)!
    expect(imbue.release).toMatchObject({ controlLevel: 7, price: 2 })
    const base = prepareAttack(placed, melee, knight, [])!
    const attack: AttackCheck = { key: 'attack-control', plan: { ...base, imbue }, d20: [18] }
    const ready = advance({ ...battle, continualImbues: [control], pending: { ...battle.pending!, tactical: placed } },
      decodeCommand(JSON.parse(JSON.stringify({ type: 'attackCheck', attack })))!)!
    const rolled = advance(ready, { type: 'attackDamage', key: attack.key, damage: { dice: [[7]], sneak: [], imbue: { dice: [] } } })!
    const applied = advance(rolled, { type: 'attackApply', key: attack.key, acted: true })!
    expect(applied.pending?.tactical?.enemies[0]).toMatchObject({ hp: 16, conditions: ['charmed'] })
    expect(applied.pending?.mesmerOrders).toEqual([{ source: attack.key, control: 1,
      token: linkedToken(placed, { type: 'creature', id: 1 })!.id, round: 1 }])
  })

  it('reduz o dano de um ataque imbuído e reserva primeiro a Mana da entrega', () => {
    const caster = placeParticipant(board, { type: 'hero', id: 1 }, 0, 0)
    const placed = placeParticipant(caster, { type: 'creature', id: 1 }, 1, 0)
    const roundWards = addRoundWards(1, undefined, [{ enemyId: 1 }], { key: 'cast-ward-review', actor: 1 })
    const warded = { ...battle, continualImbues: [prepared], pending: { ...battle.pending!, tactical: placed, roundWards } }
    const imbue = planImbue(prepared, { source: prepared.key, release }, sheet, resources, target, false)!
    const base = prepareAttack(placed, melee, knight, [])!
    const attack: AttackCheck = { key: 'attack-warded-review', plan: { ...base, armor: base.armor + 1, imbue }, d20: [18] }
    const ready = advance(warded, { type: 'attackCheck', attack })!
    const damage = { dice: [[7]], sneak: [], imbue: { dice: [[5]] } }
    const rolled = advance(ready, { type: 'attackDamage', key: attack.key, damage })!
    const payment = imbue.release!
    const react = (amount: number): WardReactionCommand => ({
      type: 'wardReact', source: 'cast-ward-review', skill: 'arcana', amount, circumstance: 'normal',
      hit: { type: 'attack', key: attack.key, target: 1 },
      reaction: { actor: 1, source: 'cast-ward-review', skill: 'arcana', amount, mana: payment.mana,
        difficulty: 14, face: 18, modifier: 0, dice: Array<number>(amount).fill(6) },
    })
    expect(advance(rolled, react(payment.mana - payment.price + 1))).toBeUndefined()
    const command = decodeCommand(JSON.parse(JSON.stringify(react(1))))!
    const staged = advance(rolled, command)!
    expect(advance(staged, command)).toBeUndefined()
    expect(attackDamage(staged.pending!.attack!)).toBe(2)
    const finished = advance(staged, { type: 'attackApply', key: attack.key, acted: true })!
    expect(finished.pending?.tactical?.enemies[0]?.hp).toBe(18)
    const delivered = payImbue(knight, sheet, payment, 'imbue-test')!
    const paid = payWardReactions(delivered, [staged.pending!.attack!.ward!], attack.key, payment.price)!
    expect(paid.tracking?.mana).toBe(payment.mana - payment.price - 1)
    expect(payWardReactions(paid, [staged.pending!.attack!.ward!], attack.key, payment.price)).toBe(paid)
  })

  it('aplica Escudo Arcano imbuído após o dano da arma e conserva a Armadura base da criatura', () => {
    const ward = { ...prepared, spell: 'ward' }
    const imbue = planImbue(ward, { source: ward.key, release: { ...release, mode: 'effect' } }, sheet, resources, target, false)!
    const plan = prepareAttack(board, melee, knight, [])!
    const attack: AttackCheck = { key: 'attack-ward', plan: { ...plan, imbue }, d20: [18], damage: { dice: [[7]], sneak: [], imbue: { dice: [] } } }
    expect(imbue.release?.tracksWard).toBe(true)
    const ready = advance({ ...battle, continualImbues: [ward] }, { type: 'attackCheck', attack: { ...attack, damage: undefined } })!
    const rolled = advance(ready, { type: 'attackDamage', key: attack.key, damage: attack.damage! })!
    const applied = advance(rolled, { type: 'attackApply', key: attack.key, acted: true })!
    expect(applied.pending?.tactical?.enemies[0]).toMatchObject({ hp: 16, armor: 3 })
    expect(wardedCombatants(applied.pending?.tactical, applied.pending).enemies).toEqual(new Set([1]))
  })

  it('entrega Medo imbuído apenas quando a fonte visível é diferente da criatura atingida', () => {
    const placed = placeParticipant(placeParticipant(board, { type: 'hero', id: 1 }, 0, 0), { type: 'creature', id: 1 }, 1, 0)
    const source = linkedToken(placed, { id: 1, type: 'hero' })!.id
    const victim = linkedToken(placed, { id: 1, type: 'creature' })!.id
    const caster = deriveCharacter({ ...knight, spells: { ...knight.spells, 'class-2': 'fear' } })
    const fear = { ...prepared, spell: 'fear' }
    const option = (fearSource?: number) => ({ source: fear.key, release: { ...release, mode: 'effect' as const, fearSource } })
    expect(planImbue(fear, option(), caster, resources, target, false)).toBeUndefined()
    const base = prepareAttack(placed, melee, knight, [])!
    const state = { ...battle, continualImbues: [fear], pending: { ...battle.pending!, tactical: placed } }
    const check = (fearSource: number): AttackCheck => ({ key: 'attack-fear', d20: [18],
      plan: { ...base, imbue: planImbue(fear, option(fearSource), caster, resources, target, false)! } })
    expect(check(victim).plan.imbue?.release?.fearSource).toBe(victim)
    expect(advance(state, { type: 'attackCheck', attack: check(victim) })).toBeUndefined()
    const attack = check(source)
    const ready = advance(state, decodeCommand(JSON.parse(JSON.stringify({ type: 'attackCheck', attack })))!)!
    const rolled = advance(ready, { type: 'attackDamage', key: attack.key, damage: { dice: [[7]], sneak: [], imbue: { dice: [] } } })!
    const applied = advance(rolled, { type: 'attackApply', key: attack.key, acted: true })!
    expect(applied.pending?.tactical?.enemies[0]).toMatchObject({ conditions: ['frightened'], effects: [
      { spell: { fear: { caster: 1, source } } },
    ] })
  })

  it('entrega Teletransporte imbuído à criatura que sobrevive ao ataque', () => {
    const caster = { ...knight, spells: { ...knight.spells, 'class-2': 'blink' } }
    const goblin = { ...board, enemies: [{ ...target, profileId: 'goblin' }] }
    const placed = placeParticipant(placeParticipant(goblin, { type: 'hero', id: 1 }, 0, 0), { type: 'creature', id: 1 }, 1, 0)
    const marker = linkedToken(placed, { id: 1, type: 'creature' })!
    const blink = { ...prepared, spell: 'blink' }
    const imbue = planImbue(blink, { source: blink.key, release: { ...release, mode: 'effect' } }, deriveCharacter(caster), resources, target, false)!
    const plan = prepareAttack(placed, melee, knight, [])!
    const attack: AttackCheck = { key: 'attack-blink', plan: { ...plan, imbue }, d20: [18] }
    const state = { ...battle, continualImbues: [blink], pending: { ...battle.pending!, tactical: placed } }
    const ready = advance(state, decodeCommand(JSON.parse(JSON.stringify({ type: 'attackCheck', attack })))!)!
    expect(blinkSpellActive(placed, ready.pending!, marker)).toBe(false)
    const rolled = advance(ready, { type: 'attackDamage', key: attack.key, damage: { dice: [[7]], sneak: [], imbue: { dice: [] } } })!
    const applied = advance(rolled, { type: 'attackApply', key: attack.key, acted: true })!
    expect(applied.pending?.tactical?.enemies[0]?.hp).toBe(16)
    expect(blinkSpellActive(applied.pending!.tactical!, applied.pending!, marker)).toBe(true)
    const move: Command = { type: 'combatMove', step: { actor: marker.id, token: true, round: 1, mode: 'blink',
      from: { x: 1, y: 0 }, to: { x: 3, y: 0 }, rules: tokenMovementRules(placed, marker, true)! } }
    const moved = advance(applied, move)!
    expect(linkedToken(moved.pending!.tactical!, { id: 1, type: 'creature' })?.x).toBe(3)
    expect(moved.pending?.movement?.tokenSpent?.[marker.id]).toEqual({ used: 0, skippedMove: true })
    expect(moved.pending?.movement?.spent).toEqual({})
  })

  it('entrega Relâmpago imbuído e aplica o crítico do feitiço pelo mesmo ataque', () => {
    const caster = { ...knight, spells: { ...knight.spells, 'class-2': 'zap' } }
    const zap = { ...prepared, spell: 'zap' }
    const imbue = planImbue(zap, { source: zap.key, release: { ...release, mode: 'effect' } }, deriveCharacter(caster), resources, target, false)!
    const plan = prepareAttack(board, melee, knight, [])!
    const attack: AttackCheck = { key: 'attack-zap', plan: { ...plan, imbue }, d20: [20] }
    const state = { ...battle, continualImbues: [zap] }
    const ready = advance(state, decodeCommand(JSON.parse(JSON.stringify({ type: 'attackCheck', attack })))!)!
    const rolled = advance(ready, { type: 'attackDamage', key: attack.key, damage: { dice: [[7]], sneak: [], imbue: { dice: [] }, benefit: 'spell' } })!
    const applied = advance(rolled, { type: 'attackApply', key: attack.key, acted: true })!
    expect(applied.pending?.tactical?.enemies[0]).toMatchObject({ hp: 16, conditions: ['paralyzed'] })
    const ended = advance(applied, { type: 'tactical', board: { ...applied.pending!.tactical!, time: { ...board.time, round: 2 } } })!
    expect(ended.pending?.tactical?.enemies[0]?.conditions).toEqual([])
  })

  it('entrega Desacelerar imbuído e guarda a amplificação para o movimento do alvo', () => {
    const caster = { ...knight, spells: { ...knight.spells, 'class-2': 'tempo' } }
    const tempo = { ...prepared, spell: 'tempo' }
    const scene = placeParticipant(placeParticipant(board, { id: 1, type: 'hero' }, 0, 0), { id: 1, type: 'creature' }, 1, 0)
    const imbue = planImbue(tempo, { source: tempo.key, release: { ...release, mode: 'effect', tempo: 'slower', effect: 1 } },
      deriveCharacter(caster), resources, target, false)!
    expect(imbue.release).toMatchObject({ tempo: 'slower', effect: 1, price: 2 })
    const plan = prepareAttack(scene, melee, knight, [])!
    const attack: AttackCheck = { key: 'attack-tempo', plan: { ...plan, imbue }, d20: [18] }
    const state = { ...battle, continualImbues: [tempo], pending: { ...battle.pending!, tactical: scene } }
    const checked = advance(state, decodeCommand(JSON.parse(JSON.stringify({ type: 'attackCheck', attack })))!)!
    const rolled = advance(checked, { type: 'attackDamage', key: attack.key, damage: { dice: [[7]], sneak: [], imbue: { dice: [] } } })!
    const applied = advance(rolled, { type: 'attackApply', key: attack.key, acted: true })!
    const targetToken = linkedToken(scene, { id: 1, type: 'creature' })!
    expect(applied.pending?.spellSpeeds).toMatchObject([{ token: targetToken.id, feet: -10 }])
  })

  it('Enfeitiçar imbuído vale após o dano da arma e registra o conjurador que preparou a arma do aliado', () => {
    const caster = { ...knight, spells: { ...knight.spells, 'class-2': 'charm' } }
    const charm = { ...prepared, spell: 'charm', caster: 'hazel', continual: undefined }
    const imbue = planImbue(charm, { source: charm.key, release: { ...release, mode: 'effect' } }, deriveCharacter(caster), resources, target, false)!
    const plan = prepareAttack(board, melee, knight, [])!
    const attack: AttackCheck = { key: 'attack-charm', plan: { ...plan, imbue }, d20: [18] }
    const state = { ...battle, pending: { ...battle.pending!, roundImbues: [charm] } }
    const checked = advance(state, { type: 'attackCheck', attack })!
    const rolled = advance(checked, { type: 'attackDamage', key: attack.key, damage: { dice: [[7]], sneak: [], imbue: { dice: [] } } })!
    const applied = advance(rolled, { type: 'attackApply', key: attack.key, acted: true })!
    expect(applied.pending?.tactical?.enemies[0]).toMatchObject({
      hp: 16, conditions: ['charmed'], effects: [{ spell: { charmCaster: 2 } }],
    })
  })

  it('entrega Confusão imbuída e conserva o crítico contínuo depois de avançar a rodada', () => {
    const caster = { ...knight, spells: { ...knight.spells, 'class-2': 'confuse' } }
    const confuse = { ...prepared, spell: 'confuse' }
    const imbue = planImbue(confuse, { source: confuse.key, release: { ...release, mode: 'effect' } }, deriveCharacter(caster), resources, target, false)!
    const plan = prepareAttack(board, melee, knight, [])!
    const attack: AttackCheck = { key: 'attack-confuse', plan: { ...plan, imbue }, d20: [20] }
    const state = { ...battle, continualImbues: [confuse] }
    const checked = advance(state, decodeCommand(JSON.parse(JSON.stringify({ type: 'attackCheck', attack })))!)!
    const rolled = advance(checked, { type: 'attackDamage', key: attack.key, damage: { dice: [[7]], sneak: [], imbue: { dice: [] }, benefit: 'spell' } })!
    const applied = advance(rolled, { type: 'attackApply', key: attack.key, acted: true })!
    const next = advance(applied, { type: 'tactical', board: { ...applied.pending!.tactical!, time: { ...board.time, round: 2 } } })!
    expect(next.pending?.tactical?.enemies[0]).toMatchObject({ conditions: ['confused'], effects: [{ spell: { continual: true } }] })
  })

  it('conserva a redução contínua de Congelar no crítico da arma imbuída', () => {
    const caster = { ...knight, spells: { ...knight.spells, 'class-2': 'freeze' } }
    const freeze = { ...prepared, spell: 'freeze' }
    const scene = placeParticipant(placeParticipant(board, { id: 1, type: 'hero' }, 0, 0), { id: 1, type: 'creature' }, 1, 0)
    const imbue = planImbue(freeze, { source: freeze.key, release: { ...release, mode: 'effect' } }, deriveCharacter(caster), resources, target, false)!
    const plan = prepareAttack(scene, melee, knight, [])!
    const attack: AttackCheck = { key: 'attack-freeze', plan: { ...plan, imbue }, d20: [20] }
    const state = { ...battle, continualImbues: [freeze], pending: { ...battle.pending!, tactical: scene } }
    const checked = advance(state, decodeCommand(JSON.parse(JSON.stringify({ type: 'attackCheck', attack })))!)!
    const rolled = advance(checked, { type: 'attackDamage', key: attack.key, damage: { dice: [[7]], sneak: [], imbue: { dice: [] }, benefit: 'spell' } })!
    const applied = advance(rolled, { type: 'attackApply', key: attack.key, acted: true })!
    const next = advance(applied, { type: 'tactical', board: { ...applied.pending!.tactical!, time: { ...scene.time, round: 2 } } })!
    expect(next.pending?.spellSpeeds).toMatchObject([{ spell: 'freeze', feet: -10, continual: true }])
  })

  it('aplica Sono depois do dano da própria arma imbuída', () => {
    const caster = { ...knight, spells: { ...knight.spells, 'class-2': 'sleep' } }
    const sleep = { ...prepared, spell: 'sleep' }
    const foe = { ...target, profileId: 'spider-giant' }
    const scene = { ...board, enemies: [foe] }
    const imbue = planImbue(sleep, { source: sleep.key, release: { ...release, mode: 'effect' } }, deriveCharacter(caster), resources, foe, false)!
    expect(imbue.release?.sleepLimit).toBe(7)
    const plan = prepareAttack(scene, melee, knight, [])!
    const attack: AttackCheck = { key: 'attack-sleep', plan: { ...plan, imbue }, d20: [18] }
    const state = { ...battle, continualImbues: [sleep], pending: { ...battle.pending!, tactical: scene } }
    const checked = advance(state, decodeCommand(JSON.parse(JSON.stringify({ type: 'attackCheck', attack })))!)!
    const rolled = advance(checked, { type: 'attackDamage', key: attack.key, damage: { dice: [[7]], sneak: [], imbue: { dice: [] } } })!
    const applied = advance(rolled, { type: 'attackApply', key: attack.key, acted: true })!
    expect(applied.pending?.tactical?.enemies[0]).toMatchObject({ hp: 16, conditions: ['unconscious'] })
  })

  it('entrega Imobilizar a uma criatura imune a Choque e conserva a duração do crítico imbuído', () => {
    const caster = { ...knight, spells: { ...knight.spells, 'class-2': 'hold' } }
    const hold = { ...prepared, spell: 'hold' }
    const foe = { ...target, profileId: 'mermaid' }
    const scene = { ...board, enemies: [foe] }
    const imbue = planImbue(hold, { source: hold.key, release: { ...release, mode: 'effect' } }, deriveCharacter(caster), resources, foe, false)!
    const plan = prepareAttack(scene, melee, knight, [])!
    const attack: AttackCheck = { key: 'attack-hold', plan: { ...plan, imbue }, d20: [20] }
    const state = { ...battle, continualImbues: [hold], pending: { ...battle.pending!, tactical: scene } }
    const checked = advance(state, { type: 'attackCheck', attack })!
    const rolled = advance(checked, { type: 'attackDamage', key: attack.key, damage: { dice: [[7]], sneak: [], imbue: { dice: [] }, benefit: 'spell' } })!
    const applied = advance(rolled, { type: 'attackApply', key: attack.key, acted: true })!
    expect(applied.pending?.tactical?.enemies[0]).toMatchObject({ hp: 16, conditions: ['paralyzed'], effects: [{ spell: { lastRound: 6 } }] })
  })

  it('bloqueia preparo em outra arma e entrega pelo ataque quando a linha está obstruída', () => {
    const caster = placeParticipant(board, { type: 'hero', id: 1 }, 0, 0)
    const ally = placeParticipant(caster, { type: 'hero', id: 2 }, 3, 0)
    const placed = placeParticipant(ally, { type: 'creature', id: 1 }, 1, 0)
    const motion = combatTerrain(placed, undefined, { x: 1, y: 0 }, 'wall')
    const scene = { ...battle, continualImbues: [prepared], pending: { ...battle.pending!, tactical: placed } }
    const lend = { type: 'imbuePrepare', respectsWalls: true, imbue: { ...prepared, key: 'imbue-ally', wielder: 'hazel', continual: undefined } }
    const command = decodeCommand(lend)!
    expect(advance(scene, command)).toBeDefined()
    const shaded = { ...scene, pending: { ...scene.pending, movement: motion } }
    expect(advance(shaded, command)).toBeUndefined()
    const selection = { ...melee, imbue: { source: prepared.key, release } }
    expect(prepareAttack(placed, selection, knight, [], motion)).toBeUndefined()
    expect(prepareAttack(placed, melee, knight, [], motion)).toBeUndefined()
    const plan = prepareAttack(placed, selection, knight, [])!
    const imbue = planImbue(prepared, selection.imbue, sheet, resources, target, false)!
    const attack = { key: 'attack-clear-spell', plan: { ...plan, imbue }, d20: [18] }
    expect(decodeCommand({ type: 'attackCheck', attack })).toBeDefined()
    expect(advance(scene, { type: 'attackCheck', attack })).toBeDefined()
    expect(advance(shaded, { type: 'attackCheck', attack })).toBeUndefined()
  })

  it('prepara sem gastar Mana com o Foco da espada e guarda Enfeitiçar na campanha', () => {
    expect(imbueWeapons(sheet)).toContainEqual({ id: 'longsword-1', name: ['Espada longa', 'Longsword'], equipped: true })
    expect(canPrepareImbue(sheet, 'burn', resources)).toBe(true)
    expect(canPrepareImbue(sheet, 'burn', { ...resources, currentMana: 0 })).toBe(true)
    expect(canPrepareImbue(sheet, 'burn', { ...resources, conditionIds: ['paralyzed'] })).toBe(false)
    expect(canPrepareImbue(sheet, 'freeze', resources)).toBe(false)
    expect(canKeepImbue(sheet, 'burn')).toBe(true)
    const command = decodeCommand(JSON.parse(JSON.stringify({ type: 'imbuePrepare', imbue: prepared })))!
    const armed = advance(battle, command)!
    expect(armed.continualImbues).toEqual([prepared])
    expect(armed.pending?.tactical?.acted?.heroIds).toEqual([1])
    expect(advance(armed, command)).toBeUndefined()
    expect(activeImbues({ ...armed, pending: undefined })).toEqual([prepared])
  })

  it('permite trocar pelo Movimento só na mesma arma, preserva a Ação e vence o preparo comum após a rodada', () => {
    const armed = advance(battle, { type: 'imbuePrepare', imbue: prepared })!
    const change = { ...prepared, key: 'imbue-ward', spell: 'ward' }
    expect(canChangeImbueWithMove(sheet, prepared, change)).toBe(true)
    expect(canChangeImbueWithMove(sheet, undefined, change)).toBe(false)
    expect(canChangeImbueWithMove(sheet, prepared, { ...change, weapon: 'dagger-1' })).toBe(false)
    const switched = advance(armed, { type: 'imbuePrepare', imbue: change, move: true })!
    expect(switched.pending?.tactical?.acted?.heroIds).toEqual([1])
    expect(switched.pending?.movement?.spent[1]?.skippedMove).toBe(true)
    expect(switched.continualImbues).toEqual([change])
    expect(advance(switched, { type: 'imbuePrepare', imbue: { ...prepared, key: 'imbue-new' }, move: true })).toBeUndefined()
    const temporary = { ...prepared, wielder: 'hazel', continual: undefined }
    const ally = advance(battle, { type: 'imbuePrepare', imbue: temporary })!
    expect(activeImbues(ally)).toEqual([temporary])
    const next = { ...ally, pending: { ...ally.pending!, tactical: { ...board, time: { ...board.time, round: 2 } } } }
    expect(activeImbues(next)).toEqual([])
  })

  it('usa o mesmo acerto, aplica Armadura uma vez, cobra Mana uma vez e limita o Surto à rodada', () => {
    const imbue = planImbue(prepared, { source: prepared.key, release: { ...release, surge: true } }, sheet, resources, target, false)!
    expect(imbue.release).toMatchObject({ price: 1, mana: 5, surge: true, damage: { count: 1, sides: 6 } })
    expect(planImbue(prepared, { source: prepared.key, release: { ...release, surge: true } }, sheet, resources, target, true)).toBeUndefined()
    expect(planImbue(prepared, { source: prepared.key, release }, sheet, { ...resources, currentMana: 1 }, target, false)).toBeUndefined()
    const plan = { ...prepareAttack(board, melee, knight, [])!, difficulty: 10, modifier: 0 as const, imbue }
    const attack: AttackCheck = { key: 'attack-imbued', plan, d20: [14], damage: { dice: [[4]], sneak: [], imbue: { dice: [[5]] } } }
    expect(validAttackDamage(attack, attack.damage!)).toBe(true)
    expect(validAttackDamage(attack, { ...attack.damage!, imbue: undefined })).toBe(false)
    expect(attackDamage(attack)).toBe(6)
    expect(applyAttackToBoard(board, attack, true).enemies[0]).toMatchObject({ hp: 14, conditions: ['burning'], counters: [{ value: 4 }] })
    const paid = payImbue(knight, sheet, imbue.release!, 'imbue-imbued')!
    expect(paid.tracking?.mana).toBe(4)
    expect(payImbue(paid, sheet, imbue.release!, 'imbue-imbued')).toBe(paid)
    const ready = { ...battle, continualImbues: [prepared] }
    const started = advance(ready, { type: 'attackCheck', attack: { ...attack, damage: undefined } })!
    const rolled = decodeCommand(JSON.parse(JSON.stringify({ type: 'attackDamage', key: attack.key, damage: attack.damage })))!
    const next = advance(advance(started, rolled)!, { type: 'attackApply', key: attack.key, acted: true })!
    expect(usedArcaneSurge(next, 'iria')).toBe(true)
    expect(next.pending?.tactical?.enemies[0]?.hp).toBe(14)
    expect(activeImbues(next)).toEqual([prepared])
    expect(advance(next, { type: 'attackApply', key: attack.key, acted: true })).toBeUndefined()
    expect(usedArcaneSurge({ ...next, pending: { ...next.pending!, tactical: { ...board, time: { ...board.time, round: 2 } } } }, 'iria')).toBe(false)
  })

  it('mantém o dano da arma contra imunidade só ao feitiço e permite Fluxo sem pagar pela entrega', () => {
    const immune = { ...target, profileId: 'dragon-hatchling', name: 'Dragão vermelho' }
    const imbue = planImbue(prepared, { source: prepared.key, release, esoteric: true }, sheet, resources, immune, false)!
    expect(imbue).toMatchObject({ converted: 'Fogo', release: { relation: 'immune' } })
    const plain = { ...prepareAttack(board, melee, knight, [])!, difficulty: 10 }
    expect(attackDamage({ key: 'attack-test', plan: { ...plain, imbue }, d20: [14],
      damage: { dice: [[5]], sneak: [], imbue: { dice: [] } } })).toBe(2)
    expect(planImbue(prepared, { source: prepared.key, esoteric: true }, sheet, { ...resources, currentMana: 0 }, target, false))
      .toEqual({ source: prepared.key, spell: 'burn', converted: 'Fogo' })
  })
})

describe('Espada e feitiçaria', () => {
  it.each(['attack', 'cast'] as const)('combina a primeira ação %s com a outra ação uma vez por rodada', firstKind => {
    expect(knowsSwordSorcery('magus', 9)).toBe(false)
    expect(knowsSwordSorcery('magus', 10)).toBe(true)
    expect(knowsSwordSorcery('wizard', 10)).toBe(false)
    const tactical = placeParticipant(placeParticipant(board, { id: 1, type: 'hero' }, 1, 1), { id: 1, type: 'creature' }, 2, 1)
    const choices = { ...knight, progress: advancedPlayClass('magus', 10).progress }
    const attack = { ...prepareAttack(tactical, melee, choices, [])!, difficulty: 10, modifier: 0 as const }
    const cast = prepareCast(tactical, { ...newCastDraft(1, 'ward'), targets: [linkedToken(tactical, { id: 1, type: 'hero' })!.id] }, choices)!
    const commandsFor = (kind: 'attack' | 'cast', swordSorcery: 'first' | 'second'): [Command, Command] => kind === 'cast'
      ? [{ type: 'spellCheck', cast: { key: 'cast-ward', plan: { ...cast, swordSorcery }, d20: [] } }, { type: 'spellApply', key: 'cast-ward' }]
      : [{ type: 'attackCheck', attack: { key: 'attack-sword', plan: { ...attack, swordSorcery }, d20: [1] } }, { type: 'attackApply', key: 'attack-sword', acted: true }]
    const apply = (state: SoloState, commands: readonly Command[]) => commands.reduce(
      (entry, command) => advance(entry, decodeCommand(JSON.parse(JSON.stringify(command)))!)!, state)

    const start = { ...battle, pending: { ...battle.pending!, tactical } }
    const first = apply(start, commandsFor(firstKind, 'first'))
    const nextKind = firstKind === 'cast' ? 'attack' : 'cast'
    const [prepare, resolve] = commandsFor(nextKind, 'second')
    expect(advance(first, commandsFor(firstKind, 'second')[0])).toBeUndefined()
    expect(advance(first, { type: 'tactical', board: { ...tactical, acted: undefined } })).toBeUndefined()
    expect(advance({ ...first, pending: { ...first.pending!, opposition: { ...initialOpposition,
      turn: { round: 1, damage: 0, reaction: 1 } } } }, prepare)).toBeUndefined()
    const staged = apply(first, [prepare])
    if (resolve.type === 'attackApply') expect(advance(staged, { ...resolve, acted: false })).toBeUndefined()
    const finished = apply(staged, [resolve])
    expect(finished.pending?.movement?.spent[1]?.swordSorcery).toBe('both')
    expect(finished.pending?.tactical?.acted?.heroIds).toEqual([1])
    expect(advance(finished, prepare)).toBeUndefined()
    const nextRound = apply(finished, [{ type: 'tactical', board: { ...tactical, time: { ...tactical.time, round: 2 } } }])
    expect(advance(nextRound, commandsFor(firstKind, 'first')[0])).toBeDefined()
  })
})
