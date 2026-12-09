import { afterEach, describe, expect, it, vi } from 'vitest'
import { gmHeroForm } from '@vagabond/domain/gm-druid'
import { gmSetHeroBeastForm } from '@vagabond/domain/gm-size'
import { newEncounter, placeParticipant } from '@vagabond/domain/gm-table'
import { attackDistance, naturalDefense, prepareAttack, rollAttackDamage } from '../apps/web/src/solo/hero-attack'
import type { AttackCheck } from '../apps/web/src/solo/hero-attack'
import { advance } from '../apps/web/src/solo/engine'
import type { Command } from '../apps/web/src/solo/engine'
import { decodeCommand, replay } from '../apps/web/src/solo/library'
import { beastAttacks, stepBeastRecharges } from '../apps/web/src/solo/beast-actions'
import { advancedPlayClass } from './fixtures/class-play'

const druid = { ...advancedPlayClass('druid', 10), name: 'Iria', weapons: [] }
const combat: Command[] = [{ type: 'link', hero: 'iria' }, { type: 'begin', id: 'settle' }, { type: 'roll', face: 1 }, { type: 'confirm' },
  { type: 'begin', id: 'travel', target: 'crossing', navigator: 'iria', speed: 35, pace: 'normal' }, { type: 'confirm' },
  { type: 'begin', id: 'checkTravel' }, { type: 'rollPool', faces: [1, 2] }, { type: 'confirm' },
  { type: 'begin', id: 'event', target: 'encounter' }, { type: 'roll', face: 1 }]

function encounter(profileId: string, targetProfile: string, targetX: number) {
  const enemy = { id: 1, name: 'Alvo', profileId: targetProfile, hp: 50, maxHp: 50, armor: 1, morale: 8, conditions: [], attacks: '' }
  const empty = { ...newEncounter(1), heroIds: [1], enemies: [enemy], time: { round: 1, scene: 0, shift: 0 } }
  const hero = placeParticipant(empty, { id: 1, type: 'hero' }, 4, 4)
  const board = gmSetHeroBeastForm(placeParticipant(hero, { id: 1, type: 'creature' }, targetX, 4), 1,
    { profileId, variant: 0, continual: true, ownActions: false, usesCastingSkill: true })
  return { board, history: [...combat, { type: 'tactical', board } satisfies Command] }
}

function naturalAttack(board: ReturnType<typeof encounter>['board'], name: string, roll: number) {
  const natural = beastAttacks(gmHeroForm(board, 1)!).find(action => action.names[1] === name)!
  const plan = prepareAttack(board, { actor: 1, target: 1, weapon: natural.weapon, skill: 'survival', alternate: false,
    circumstance: 'normal', spendLuck: false, close: attackDistance(board, 1, 1) === 5, relation: 'ordinary', flanked: false, steadyAim: false }, druid, [])!
  return { key: 'attack-beast-special', plan, d20: [roll] } satisfies AttackCheck
}

afterEach(() => vi.restoreAllMocks())

describe('Ataques de fera com Recarga', () => {
  it('resolve Cuspir ácido por Sobrevivência, com Selvageria, e aplica Em Chamas (Cd6)', () => {
    const { board, history } = encounter('slug-giant', 'goblin', 8)
    const attack = naturalAttack(board, 'Acid Spit', 19)
    expect(attack.plan).toMatchObject({ naturalDice: 3, sides: 6, bonus: 3, naturalAcid: true, close: false })
    vi.spyOn(Math, 'random').mockReturnValue(.5)
    const resolved = replay([...history, { type: 'attackCheck', attack }, { type: 'attackDamage', key: attack.key, damage: rollAttackDamage(attack) },
      { type: 'attackApply', key: attack.key, acted: false }])
    expect(resolved.pending?.tactical?.enemies[0]).toMatchObject({ hp: 36, conditions: ['burning'],
      counters: [{ value: 6, burning: { element: 'acid' } }] })
    expect(resolved.pending?.tactical?.acted?.heroIds).toEqual([1])
    expect(resolved.pending?.beastRecharges).toMatchObject([{ actor: 1, profileId: 'slug-giant', die: 4 }])
    const invalid = { ...attack, plan: { ...attack.plan, naturalAcid: undefined } }
    expect(advance(replay(history), { type: 'attackCheck', attack: invalid })).toBeUndefined()
  })

  it('conserva os PV e impede Em Chamas quando o alvo é imune a Ácido', () => {
    const { board, history } = encounter('slug-giant', 'lindworm', 8)
    const attack = naturalAttack(board, 'Acid Spit', 19)
    expect(attack.plan.relation).toBe('immune')
    const result = replay([...history, { type: 'attackCheck', attack }, { type: 'attackDamage', key: attack.key, damage: rollAttackDamage(attack) },
      { type: 'attackApply', key: attack.key, acted: true }])
    expect(result.pending?.tactical?.enemies[0]).toMatchObject({ hp: 50, conditions: [] })
  })

  it('Modo fera ignora a imunidade a dano de fontes comuns, e respeita a imunidade a Ácido', () => {
    const slug = encounter('elephant', 'slug-giant', 6).board.enemies[0]!
    const elemental = encounter('slug-giant', 'lindworm', 8).board.enemies[0]!
    const blunt = { natural: { count: 4, element: 'Contusão' as const } }
    const acid = { natural: { count: 3, element: 'Ácido' as const } }
    expect(naturalDefense(blunt, slug, false)).toBe('immune')
    expect(naturalDefense(blunt, slug, true)).toBe('ordinary')
    expect(naturalDefense(acid, elemental, true)).toBe('immune')
  })

  it('gasta Atropelar mesmo na falha, conserva Presa e recarrega com 1 em Cd4', () => {
    const { board, history } = encounter('elephant', 'goblin', 6)
    const attack = naturalAttack(board, 'Trample', 1)
    const tusk = naturalAttack(board, 'Tusk', 18)
    expect(attack.plan).toMatchObject({ naturalDice: 4, sides: 8, bonus: 3, close: true })
    const used = [...history, { type: 'attackCheck', attack }, { type: 'attackApply', key: attack.key, acted: false }] satisfies Command[]
    const before = replay(used)
    const next = { ...before.pending!.tactical!, time: { ...board.time, round: 2 }, acted: undefined }
    expect(advance(before, { type: 'tactical', board: next })).toBeUndefined()
    expect(advance(before, { type: 'tactical', board: next, beastRechargeFaces: [5] })).toBeUndefined()
    const noRecharge = decodeCommand(JSON.parse(JSON.stringify({ type: 'tactical', board: next, beastRechargeFaces: [3] })))!
    const later = replay([...used, noRecharge])
    expect(later.pending?.beastRecharges?.[0]?.die).toBe(4)
    expect(advance(later, { type: 'attackCheck', attack })).toBeUndefined()
    expect(advance(later, { type: 'attackCheck', attack: tusk })).toBeDefined()
    const recharged = advance(later, { type: 'tactical', board: { ...next, time: { ...next.time, round: 3 } }, beastRechargeFaces: [1] })!
    expect(recharged.pending?.beastRecharges).toBeUndefined()
    expect(advance(recharged, { type: 'attackCheck', attack })).toBeDefined()
    expect(stepBeastRecharges([{ actor: 1, profileId: 'elephant', weapon: attack.plan.weapon, die: 6 }], [1])?.[0]?.die).toBe(4)
  })
})
