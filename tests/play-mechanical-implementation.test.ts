import { describe, expect, it } from 'vitest'
import { deriveCharacter } from '@vagabond/domain/character'
import type { Decisions } from '@vagabond/domain/choices'
import { potencyBonus, shieldmasterDefenseBonus } from '@vagabond/domain/attack-dice'
import { contextualDamageTotal, rollQuickDice, structuredAttackPool } from '@vagabond/domain/quick-roll'
import { activeDruidForm, polymorphFormsAt } from '@vagabond/domain/player-creatures'
import { planRaisedGroup, playCreatureProfiles, profilesForCreature, recordRaisedGroup } from '@vagabond/domain/play-creatures'
import { endTemporarySpells, planSheetRecovery, readSheetTracking, spendStudiedDie, trackConcentration } from '@vagabond/domain/sheet-tracking'
import { planTransfiguration } from '@vagabond/domain/sheet-inventory'
import { advancedPlayClass } from './fixtures/class-play'

describe('revisão mecânica para Jogar', () => {
  it.each([[2, 10, 0], [4, 10, 1], [6, 9, 1], [8, 9, 2], [10, 8, 2]])(
    'separa Remédio Amargo, Fibra e o dano normal no nível %i',
    (level, badMedicineMargin, grit) => {
      const state = advancedPlayClass('gunslinger', level)
      const sheet = deriveCharacter({
        ...state, purchases: [{ id: 'handgun', quantity: 1 }],
        weapons: [{ item: 'handgun', grip: '1h', copy: 1, hand: 'right' }],
      })
      const shot = sheet.gear.attacks.find(({ id }) => id === 'handgun-1')!
      expect(shot.badMedicineMargin).toBe(badMedicineMargin)
      expect(shot.mechanics.damage.exploding).toBe(false)
      if (grit) {
        expect(shot.criticalDamage).toMatchObject({ bonus: grit, exploding: true })
        const draws = [shot.mechanics.damage.base, 1]
        expect(contextualDamageTotal(rollQuickDice(structuredAttackPool(shot.criticalDamage!, { check: false }),
          () => draws.shift()!))).toBe(shot.mechanics.damage.base + 1 + grit)
      } else expect(shot.criticalDamage).toBeUndefined()
    },
  )

  it('soma Atirador de Elite com Mira Letal e restaura apenas o modificador encerrado', () => {
    const hero = advancedPlayClass('gunslinger', 1)
    const state: Decisions = {
      ...hero, array: 6, base: { ...hero.base, awareness: 7, luck: 2 }, trainings: { ...hero.trainings, 0: 'ranged' },
      perks: { initial: { id: 'sharpshooter' } }, purchases: [{ id: 'handgun', quantity: 1 }],
      weapons: [{ item: 'handgun', grip: '1h', copy: 1, hand: 'right' }],
      tracking: { counters: { deadeye: 3 }, concentration: ['ability-sharpshooter'] },
    }
    const crit = (choices: Decisions) => deriveCharacter(choices).gear.attacks.find(({ id }) => id === 'handgun-1')?.critic
    const base = crit({ ...state, tracking: {} })!
    expect(deriveCharacter(state).countPerk('sharpshooter')).toBe(1)
    expect(crit(state)).toBe(base - 4)
    expect(crit({ ...state, tracking: trackConcentration(state.tracking, []) })).toBe(base - 3)
    expect(crit({ ...state, tracking: { counters: { deadeye: 10 } } })).toBe(base - 3)
  })

  it('aplica Dilacerar aos dados adicionais e somente durante Fúria', () => {
    const state = advancedPlayClass('barbarian', 8)
    const raw: Decisions = { ...state, purchases: [{ id: 'dagger', quantity: 1 }],
      weapons: [{ item: 'dagger', grip: '1h', copy: 1, hand: 'right' }] }
    const getAttack = (hero: Decisions) => deriveCharacter(hero).gear.attacks.find(({ id }) => id === 'dagger-1')!.mechanics.damage
    expect(getAttack(raw).bonusPerDie).toBeUndefined()
    const active = getAttack({ ...raw, tracking: { conditions: [{ id: 'berserk', note: '' }] } })
    expect(active.bonusPerDie).toBe(2)
    const pool = structuredAttackPool(active, { check: false })
    const rolls = [pool[0].sides, 1]
    expect(contextualDamageTotal(rollQuickDice(pool, () => rolls.shift()!))).toBe(pool[0].sides + 5)
    expect([-2, 0, 1, 4, 5].map(shieldmasterDefenseBonus)).toEqual([0, 0, 1, 4, 5])
  })

  it('usa a mesma Arma Letal para o Ladino e o Grande Final do Arlequim', () => {
    const rogue = advancedPlayClass('rogue', 10)
    const advances = rogue.progress!.advances!.map((advance, index) => index === 8
      ? { ...advance, choices: { ...advance.choices, jesterFinale: 'lethal-weapon' as const } } : advance)
    const jester: Decisions = { ...rogue, heroClass: 'jester', jesterPath: 'sneak-attack', progress: { ...rogue.progress!, advances } }
    const lethal = (state: Decisions) => deriveCharacter(state).features.find(({ id }) => id === 'rogue-lethal-weapon')
    expect(lethal(jester)).toBeDefined()
    expect(lethal(jester)).toEqual(lethal(rogue))
  })

  it('admite humanoides para Invocador dentro do limite e valida budget de Invocar Animais', () => {
    const human = profilesForCreature('summon', 3).find(({ id }) => id === 'acolyte')!
    expect(human).toBeDefined()
    expect(profilesForCreature('summon', human.hd - 1).some(({ id }) => id === human.id)).toBe(false)
    expect(readSheetTracking({ creatures: { summon: { profileId: human.id, name: '', hp: human.hp } } })?.creatures?.summon?.profileId).toBe(human.id)
    const hero = deriveCharacter(advancedPlayClass('wizard', 4))
    const bodies = [{ id: 'first', bodyId: 'wolf', name: '' }, { id: 'second', bodyId: 'wolf', name: '' }]
    const budget = playCreatureProfiles.get('wolf')!.hd * 2
    expect(planRaisedGroup(hero, bodies, budget - 1, true, 'beasts')).toBeUndefined()
    expect(planRaisedGroup(hero, [{ id: 'third', bodyId: human.id, name: '' }], 100, true, 'beasts')).toBeUndefined()
    const group = planRaisedGroup(hero, bodies, budget, true, 'beasts')!
    group.creatures[0].hp = 1
    const tracking = readSheetTracking({ concentration: ['beast'], creatures: recordRaisedGroup(undefined, group, 'beasts') })
    expect(tracking?.creatures?.beasts?.[0].creatures.map(({ hp }) => hp)).toEqual([1, playCreatureProfiles.get('wolf')!.hp])
    expect(trackConcentration(tracking, []).creatures?.beasts).toBeUndefined()
  })

  it('combina Selvageria do nível real com a amplificação e persiste uma forma contínua sem Concentração', () => {
    expect(Math.max(...polymorphFormsAt(4, true).map(({ hd }) => hd))).toBe(5)
    expect(Math.max(...polymorphFormsAt(4, true, 4).map(({ hd }) => hd))).toBe(9)
    expect(Math.max(...polymorphFormsAt(8, true).map(({ hd }) => hd))).toBe(10)
    const earlier = deriveCharacter(advancedPlayClass('druid', 4))
    const eligible = deriveCharacter(advancedPlayClass('druid', 6))
    const tracking = readSheetTracking({ hp: 4, wildShape: 'bear', concentration: ['ward'],
      polymorphEffect: { upcast: 1, duration: 'continual', skill: 'survival' } })
    expect(activeDruidForm(earlier, tracking)).toBeUndefined()
    expect(activeDruidForm(eligible, trackConcentration(tracking, []))?.id).toBe('bear')
    expect(trackConcentration(tracking, []).hp).toBe(4)
    expect(activeDruidForm(eligible, trackConcentration({ ...tracking, concentration: ['polymorph'],
      polymorphEffect: { upcast: 1, duration: 'focus', skill: 'survival' } }, []))).toBeUndefined()
  })

  it('gasta um Dado de Estudo, preserva feitiços permanentes e expira o feitiço temporário ao fim da Jornada', () => {
    const hero = advancedPlayClass('wizard', 2)
    const paid = spendStudiedDie({ mana: 2, counters: { study: 1, other: 2 } })!
    const tracking = { ...paid, temporarySpells: ['tempo'], concentration: ['tempo', 'ward'] }
    const known = deriveCharacter({ ...hero, tracking })
    expect(known.spells.find(({ entry }) => entry.id === 'tempo')).toMatchObject({ temporary: true })
    expect(spendStudiedDie(paid)).toBeUndefined()
    expect(endTemporarySpells(tracking)).toMatchObject({ concentration: ['ward'], counters: { study: 0, other: 2 } })
    expect(planSheetRecovery(known, tracking, 'rest')?.temporarySpells).toBeUndefined()
    expect(known.spells.some(({ entry }) => entry.id === 'ward')).toBe(true)
  })

  it('preserva bônus base de Relíquia e recalcula equipamento do Mercador sem acumular', () => {
    const base = advancedPlayClass('vanguard', 10)
    const state: Decisions = {
      ...base, heroClass: 'merchant', tracking: { ...base.tracking, customInventory: [{
        id: 1, name: 'Sabre', carried: 1, quantity: 1, slots: 1, note: 'ordem da estrela',
        profile: { kind: 'weapon', price: 250, weapon: { skills: ['melee'], damage: 6, die: true, range: 'close', grip: '1h', properties: [] },
          relicProperties: [{ id: 'weapon-bonus', value: 3 }, { id: 'bane', value: 3 }] },
      }] }, weapons: [{ item: 'custom-gear-1', grip: '1h', copy: 1, hand: 'right' }],
    }
    const gear = deriveCharacter(state).gear
    expect(gear.attacks.find(({ id }) => id === 'custom-gear-1-1')?.mechanics.damage.bonus).toBe(4)
    expect(gear.relicEffects.get('custom-gear-1')).toEqual([
      { id: 'weapon-bonus', base: 3, effective: 4, manual: false },
      { id: 'bane', base: 3, effective: 4, manual: true },
    ])
    const unequipped = deriveCharacter({ ...state, weapons: [] }).gear
    expect(unequipped.relicEffects.get('custom-gear-1')?.[0].effective).toBe(3)
    const ordinary = deriveCharacter({ ...state, heroClass: 'vanguard' }).gear
    expect(ordinary.attacks.find(({ id }) => id === 'custom-gear-1-1')?.mechanics.damage.bonus).toBe(3)
    expect(readSheetTracking(JSON.parse(JSON.stringify(state.tracking)))?.customInventory?.[0].profile?.relicProperties?.[0].value).toBe(3)
  })

  it('cobra 1 Mana por 5 pratas na mesma transação só para Artesão Arcano e aplica os níveis de Potência', () => {
    const state = { ...advancedPlayClass('alchemist', 4), purchases: [{ id: 'alchemy-tools', quantity: 1 }],
      tracking: { mana: 2, currency: 300 } }
    const hero = deriveCharacter(state)
    expect(planTransfiguration(state, hero, 'acid-basic', 1)).toEqual({ error: 'mana' })
    const advances = state.progress!.advances!.map((advance, index) => index === 1
      ? { ...advance, choices: { ...advance.choices, perk: { id: 'secret-of-mana' } } } : advance)
    const trained: Decisions = { ...state, ancestry: 'elf', elfSkill: 'arcana', spells: { elf: 'burn' },
      perks: { initial: { id: 'arcane-artisan' } }, progress: { ...state.progress!, advances } }
    const qualified = deriveCharacter(trained)
    expect(qualified.countPerk('arcane-artisan')).toBe(1)
    expect(qualified.mana).toBe(2)
    const plan = planTransfiguration(trained, qualified, 'acid-basic', 1)
    expect(plan.error).toBeUndefined()
    expect(plan.patch?.tracking).toMatchObject({ mana: 1, currency: 300, inventory: [{ id: 'acid-basic', quantity: 1 }] })
    expect(planTransfiguration(trained, qualified, 'acid-basic', 2)).toEqual({ error: 'mana' })
    expect([3, 4, 7, 8].map((level) => potencyBonus('alchemist', level))).toEqual([0, 1, 1, 2])
    expect(potencyBonus('wizard', 8)).toBe(0)
  })
})
