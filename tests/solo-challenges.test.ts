import { describe, expect, it } from 'vitest'
import { deriveCharacter } from '@vagabond/domain/character'
import { initialProgress, resizeCreationProgress } from '@vagabond/domain/progress'
import type { Decisions } from '@vagabond/domain/choices'
import { challengeApproach, challengeOptions, validChallengeCast } from '../apps/web/src/solo/challenges'
import type { ChallengeHero, ChallengeId } from '../apps/web/src/solo/challenges'
import { isCheckRoll } from '../apps/web/src/solo/checks'
import { castResources } from '../apps/web/src/solo/spell-cast'
import { buyer } from './fixtures/purchases'

const wizard: Decisions = { ...buyer, heroClass: 'wizard', name: 'Iria', trainings: { 0: 'brawl', 1: 'detect' },
  spells: { 'class-1': 'polymorph', 'class-2': 'ward', 'class-3': 'cure', 'class-4': 'light' }, tracking: { hp: 4, mana: 4 } }

function member(choices: Decisions): ChallengeHero {
  const sheet = deriveCharacter(choices)
  return { id: 'hero', name: choices.name, hp: choices.tracking?.hp ?? null, skills: sheet.skillList,
    ancestry: choices.ancestry, waterWalk: !!sheet.countPerk('water-walker'),
    conditionIds: choices.tracking?.conditions?.map(condition => condition.id), casting: { sheet, resources: castResources(sheet, choices) } }
}

describe('conjuração como abordagem de exploração', () => {
  it.each<ChallengeId>(['crossing', 'traces', 'lantern', 'sluice', 'courier', 'waymark', 'watch', 'cargo', 'message', 'crevice'])(
    'oferece perícias e feitiços aplicáveis em %s', scene => {
      const archwizard = member({ ...wizard, progress: resizeCreationProgress(initialProgress, 10) })
      const options = challengeOptions(scene, [archwizard])
      expect(options.filter(option => option.spell)).toHaveLength(scene === 'waymark' || scene === 'crossing' ? 3 : 2)
      expect(options.length).toBeGreaterThanOrEqual(5)
      for (const option of options) expect(challengeApproach(scene, option.actors[0]!.skill, option.spell)).toBeDefined()
    },
  )

  it('lista só feitiços conhecidos de um conjurador capaz de agir', () => {
    const caster = member(wizard)
    expect(challengeOptions('crossing', [caster]).filter(option => option.spell).map(option => option.spell)).toEqual(['polymorph'])
    expect(challengeOptions('crossing', [{ ...caster, hp: 0 }])).toEqual([])
    const berserk = member({ ...wizard, tracking: { ...wizard.tracking, conditions: [{ id: 'berserk', note: '' }] } })
    const blinded = member({ ...wizard, tracking: { ...wizard.tracking, conditions: [{ id: 'blinded', note: '' }] } })
    expect(challengeOptions('crossing', [berserk]).some(option => option.spell)).toBe(false)
    expect(challengeOptions('crossing', [blinded]).find(option => option.spell)?.actors[0]?.hindered).toBe(true)
    expect(challengeApproach('crossing', 'arcana', 'light')).toBeUndefined()
  })

  it('quotes the water and terrain cubes and the cost of sending a protagonist through a wide portal', () => {
    const choices: Decisions = { ...wizard, tracking: { hp: 4, mana: 3 },
      spells: { 'class-1': 'portal', 'class-2': 'aqua', 'class-3': 'terraform', 'class-4': 'light' } }
    const caster = member(choices)
    for (const [scene, spell, mana] of [['crossing', 'portal', 3], ['sluice', 'aqua', 1], ['waymark', 'terraform', 1]] as const) {
      const option = challengeOptions(scene, [caster]).find(option => option.spell === spell)
      expect(option?.actors[0]?.challengeCast).toEqual({ mana })
      expect(challengeOptions(scene, [member({ ...choices, tracking: { hp: 4, mana: 0 } })]).some(option => option.spell === spell)).toBe(false)
      expect(validChallengeCast(scene, spell, { mana })).toBe(true)
      expect(validChallengeCast(scene, spell)).toBe(false)
    }
    expect(challengeOptions('crossing', [member({ ...choices, tracking: { hp: 4, mana: 2 } })]).some(option => option.spell === 'portal')).toBe(false)
    expect(validChallengeCast('crossing', 'portal', { mana: 1 })).toBe(false)
    expect(validChallengeCast('sluice', 'gust')).toBe(true)
    expect(challengeOptions('sluice', [caster]).some(option => option.spell === 'gust')).toBe(false)
  })

  it('records an eligible flying form and rejects a walking form from a saved attempt', () => {
    const active = challengeOptions('crossing', [member(wizard)]).find(option => option.spell === 'polymorph')
    expect(active?.actors[0]?.challengeCast).toMatchObject({ mana: 0, form: expect.any(String) })
    expect(validChallengeCast('crossing', 'polymorph', active?.actors[0]?.challengeCast)).toBe(true)
    expect(validChallengeCast('crossing', 'polymorph', { mana: 0, form: 'badger' })).toBe(false)
    expect(validChallengeCast('crossing', 'polymorph')).toBe(true)
  })

  it('uses the Elf’s casting discount and visual Favor, and treats water walking as a separate benefit', () => {
    const elf = member({ ...wizard, ancestry: 'elf', resistance: '', spells: { ...wizard.spells, elf: 'aqua' }, tracking: { hp: 4, mana: 0 } })
    const ward = challengeOptions('sluice', [elf])
    expect(ward.find(option => option.spell === 'aqua')?.actors[0]?.challengeCast).toEqual({ mana: 0 })
    expect(ward.find(option => option.id === 'detect')?.actors[0]?.favorSource?.[0]).toBe('Olhos élficos')
    const blind = challengeOptions('sluice', [{ ...elf, conditionIds: ['blinded'] }])
    expect(blind.some(option => option.id === 'detect' || option.spell === 'aqua')).toBe(false)
    const walker = member({ ...wizard, spells: { ...wizard.spells, 'class-2': 'aqua' }, perks: { initial: { id: 'water-walker' } } })
    const finesse = challengeOptions('sluice', [walker]).find(option => option.id === 'finesse')
    expect(finesse).toMatchObject({ mode: 'hinder', actors: [{ favorSource: ['Passos sobre a água', 'Water Walker'] }] })
    expect(challengeOptions('sluice', [{ ...walker, restrained: true }]).find(option => option.id === 'finesse')?.actors[0]?.favorSource).toBeUndefined()
  })

  it('mantém o feitiço em um teste de desafio e o rejeita em outros testes', () => {
    const roll = { kind: 'challenge', d20: 17, adjustment: 3, actor: 'hero', difficulty: 13, skill: 'arcana', spell: 'polymorph' }
    expect(isCheckRoll(roll)).toBe(true)
    expect(isCheckRoll({ ...roll, kind: 'survival', skill: undefined })).toBe(false)
    expect(isCheckRoll({ ...roll, skill: undefined })).toBe(false)
    expect(isCheckRoll({ ...roll, challengeCast: { mana: 0, form: 'hawk' } })).toBe(true)
    expect(isCheckRoll({ ...roll, challengeCast: { mana: -1 } })).toBe(false)
    expect(isCheckRoll({ ...roll, spell: undefined, challengeCast: { mana: 0 } })).toBe(false)
  })
})
