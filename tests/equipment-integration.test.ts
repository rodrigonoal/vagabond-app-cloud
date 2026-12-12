import { describe, expect, it } from 'vitest'
import { deriveCharacter } from '@vagabond/domain/character'
import type { Decisions } from '@vagabond/domain/choices'
import { craftRequirements, planCraft } from '@vagabond/domain/crafting'
import { alchemicalWeapon, itemById } from '@vagabond/domain/gear'
import { planItemUse, progressRegeneration, randomPotionForm, regenerationDamageRoll } from '@vagabond/domain/item-use'
import { damageDicePool, rollQuickDice } from '@vagabond/domain/quick-roll'
import { endLocalSpell, readSheetTracking } from '@vagabond/domain/sheet-tracking'
import { planInventoryChange, planInventoryReceipt, planRelicBond, planWeaponOil } from '@vagabond/domain/sheet-inventory'
import { enchantManaRequired, itemCastingSource, namedRelicEquipment, updateEquipmentState, validEnchantPowers } from '@vagabond/domain/relic-equipment'
import { relicPowerGold, validRelicPowerValue } from '@vagabond/rulebook/relic-powers'
import { relics } from '@vagabond/rulebook/relics'
import { advancedPlayClass } from './fixtures/class-play'

const wizard = advancedPlayClass('wizard', 5)
const makeSheet = (id: string, quantity = 1): Decisions => ({
  ...wizard, purchases: [{ id, quantity }], tracking: { hp: 3, mana: 1 },
})
const power = (id: string, value = 1) => ({ id, value })

describe('equipamento na ficha', () => {
  it('valida o custo combinado de Encantar só pela amplificação e filtra o tipo de item', () => {
    const sword = itemById.get('longsword')!
    const armor = itemById.get('medium-armor')!
    const powers = [power('weapon-bonus'), power('piercing')]
    expect(enchantManaRequired(powers)).toBe(3)
    expect(validEnchantPowers(sword, powers.slice(0, 1), 1)).toBe(true)
    expect(validEnchantPowers(sword, powers.slice(1), 2)).toBe(true)
    expect(validEnchantPowers(sword, powers, 2)).toBe(false)
    expect(validEnchantPowers(sword, powers, 3)).toBe(true)
    expect(validEnchantPowers(armor, powers, 3)).toBe(false)
    expect(validEnchantPowers(armor, [power('armor-bonus')], 1)).toBe(true)
    expect(validEnchantPowers(armor, [power('store-spell')], 100)).toBe(false)
    expect(validEnchantPowers(armor, [power('moonlit')], 5)).toBe(true)
  })

  it('restaura a Armadura e retém os poderes permanentes sem empilhar o mesmo bônus', () => {
    const hero = makeSheet('elven-chain')
    hero.armor = 'elven-chain'
    const original = deriveCharacter(hero).gear.armorRating
    const saved = readSheetTracking({ localSpellEffects: { enchant: {
      target: { item: hero.armor, copy: 1 }, relicPowers: [power('armor-bonus'), power('moonlit')],
    } } })!
    hero.tracking = saved
    expect(deriveCharacter(hero).gear.armorRating).toBe(original)
    expect(deriveCharacter(hero).gear.relicEffects.get(hero.armor)?.map(({ id }) => id)).toEqual(['armor-bonus', 'moonlit'])
    hero.tracking = endLocalSpell(hero.tracking, 'enchant')
    expect(deriveCharacter(hero).gear.relicEffects.get(hero.armor)?.map(({ id }) => id)).toEqual(['armor-bonus'])
  })

  it('aplica Midas ao poder temporário sem alterar a base nem a outra cópia', () => {
    const hero = makeSheet('dagger', 2)
    hero.heroClass = 'merchant'
    const advanced = advancedPlayClass('barbarian', 10)
    hero.progress = advanced.progress
    hero.weapons = [{ item: 'dagger', copy: 1, grip: '1h' }, { item: 'dagger', copy: 2, grip: '1h' }]
    hero.tracking = { localSpellEffects: { enchant: { target: { item: 'dagger', copy: 2 }, relicPowers: [power('weapon-bonus')] } } }
    const attacks = deriveCharacter(hero).gear.attacks.filter(({ id }) => id.startsWith('dagger'))
    expect(attacks.map(({ mechanics }) => mechanics.damage.bonus ?? 0)).toEqual([0, 2])
    hero.weapons = [hero.weapons[0]]
    const unequipped = deriveCharacter(hero).gear
    expect(unequipped.enchantments.has('dagger-2')).toBe(true)
    expect(unequipped.throwableAttacks.find(({ id }) => id === 'dagger-2')?.mechanics.damage.bonus).toBe(1)
    hero.tracking = endLocalSpell(hero.tracking, 'enchant')
    expect(deriveCharacter(hero).gear.throwableAttacks.find(({ id }) => id === 'dagger-2')?.mechanics.damage.bonus).toBe(0)
  })

  it('mantém o Cd estruturado e só altera a cópia registrada', () => {
    const hero = makeSheet('longsword', 2)
    hero.purchases = [{ id: 'longsword', metal: 'gold', quantity: 2 }]
    hero.weapons = [{ item: 'longsword@gold', copy: 1, grip: '1h' }, { item: 'longsword@gold', copy: 2, grip: '1h' }]
    hero.tracking = updateEquipmentState(hero.tracking, { item: 'longsword@gold', copy: 1 }, { goldDie: 4 })
    hero.tracking = readSheetTracking(hero.tracking)
    const attacks = deriveCharacter(hero).gear.attacks.filter(({ id }) => id.startsWith('longsword@gold'))
    expect(attacks.map(({ goldDie }) => goldDie)).toEqual([4, 8])
    const result = rollQuickDice(damageDicePool(attacks[0].mechanics.damage), () => 1)
    expect(result.groups[0]).toMatchObject({ countdown: true, dice: [[1]] })
  })

  it('aplica desgaste e reparo da armadura de ouro na instância equipada', () => {
    const hero = makeSheet('medium-armor')
    hero.purchases = [{ id: 'medium-armor', metal: 'gold', quantity: 1 }]
    hero.armor = 'medium-armor@gold'
    const target = { item: hero.armor, copy: 1 }
    const original = deriveCharacter(hero).gear.armorRating
    hero.tracking = updateEquipmentState(hero.tracking, target, { armorWear: 2 })
    expect(deriveCharacter(hero).gear.goldArmor?.remaining).toBe(0)
    expect(deriveCharacter(hero).gear.armorRating).toBe(original - 2)
    hero.tracking = updateEquipmentState(hero.tracking, target, { armorWear: undefined })
    expect(deriveCharacter(hero).gear.armorRating).toBe(original)
  })

  it('reconhece todas as Relíquias e mantém a Bolsa de Capacidade como armazenamento interno', () => {
    expect(namedRelicEquipment.map(({ id }) => id)).toEqual(relics.map(({ id }) => id))
    expect(validRelicPowerValue(power('holding', 5))).toBe(true)
    expect(relicPowerGold(power('holding', 5))).toBe(1000)
    const hero = makeSheet('bag-of-holding')
    const sheet = deriveCharacter(hero)
    expect(sheet.gear.storageCapacity.get('bag-of-holding-1')).toBe(5)
    expect(sheet.gear.capacity).toBe(deriveCharacter(makeSheet('dagger')).gear.capacity)
    const result = planInventoryReceipt(hero, sheet, { id: 'bag-of-holding', quantity: 1 })
    expect(deriveCharacter({ ...hero, ...result.patch }).gear.storageCapacity.size).toBe(2)
  })

  it('permite declarar ocupação de uma Relíquia sem perfil e aplica Armadura negativa pelo Vínculo', () => {
    const start = makeSheet('light-armor')
    const received = planInventoryReceipt(start, deriveCharacter(start), { id: 'armor-of-vulnerability', quantity: 1 })
    expect(received.error).toBeUndefined()
    const owned = { ...start, ...received.patch }
    expect(deriveCharacter(owned).gear.lines.find(({ key }) => key === 'armor-of-vulnerability')?.carried).toBe(0)
    owned.tracking = { ...owned.tracking, relicSlots: { 'armor-of-vulnerability': 1 } }
    const moved = planInventoryChange(owned, deriveCharacter(owned), { id: 'armor-of-vulnerability', quantity: 1, carried: 1 })
    expect(moved.error).toBeUndefined()
    const carried = { ...owned, ...moved.patch }
    const linked = planRelicBond(carried, deriveCharacter(carried), 'armor-of-vulnerability', 1, true)
    const target = { item: 'armor-of-vulnerability', copy: 1 }
    const bound = { ...carried, ...linked.patch,
      tracking: readSheetTracking(updateEquipmentState(linked.patch?.tracking, target, { curseRank: 2 })) }
    expect(deriveCharacter(bound).gear.armorRating).toBe(-2)
    expect(planRelicBond(bound, deriveCharacter(bound), target.item, 1, false).error).toBe('invalid')
  })

  it('prepara arremessos sem dado inventado e só baixa o ácido na operação de uso', () => {
    expect(alchemicalWeapon(itemById.get('thunderstone')!)).toMatchObject({ die: false, damage: 0 })
    const hero = makeSheet('acid-basic', 2)
    const sheet = deriveCharacter(hero)
    const result = planItemUse(hero, sheet, { key: 'acid-basic', local: false })
    expect(sheet.gear.lines.find(({ key }) => key === 'acid-basic')?.quantity).toBe(2)
    expect(deriveCharacter({ ...hero, ...result.patch }).gear.lines.find(({ key }) => key === 'acid-basic')?.quantity).toBe(1)
  })

  it('seleciona a cópia revestida e habilita o tratamento de prata do óleo de unção', () => {
    const hero = makeSheet('dagger', 2)
    hero.purchases.push({ id: 'oil-anointing', quantity: 1 })
    hero.weapons = [{ item: 'dagger', copy: 1, grip: '1h' }, { item: 'dagger', copy: 2, grip: '1h' }]
    const result = planWeaponOil(hero, deriveCharacter(hero), 'oil-anointing', { item: 'dagger', copy: 2 })
    const after = deriveCharacter({ ...hero, ...result.patch })
    expect([...after.gear.weaponCoatings.keys()]).toEqual(['dagger-2'])
    expect(after.gear.attacks.find(({ id }) => id === 'dagger-2')?.notes.some(({ id }) => id === 'silver')).toBe(true)
  })

  it('cura e baixa uma poção na mesma operação e permite regenerar sem novo consumo', () => {
    const hero = makeSheet('potion-healing-i')
    hero.purchases.push({ id: 'potion-regeneration-i', quantity: 1 })
    const healed = planItemUse(hero, deriveCharacter(hero), { key: 'potion-healing-i', local: true, total: 3 })
    expect(healed.patch?.tracking?.hp).toBe(6)
    const current = { ...hero, ...healed.patch }
    const regen = planItemUse(current, deriveCharacter(current), { key: 'potion-regeneration-i', local: true })
    const after = { ...current, ...regen.patch }
    const tracked = progressRegeneration(deriveCharacter(after), after.tracking!, 1)
    expect(tracked?.hp).toBe(7)
    expect(tracked?.regenerationPotion).toBeUndefined()
    expect(randomPotionForm(11)?.original.toLowerCase()).toBe('frog/toad')
    expect([36, 43, 55, 66].map((face) => randomPotionForm(face)?.id))
      .toEqual(['cattle', 'spider-giant', 'cattle', 'tyrannosaurus-rex'])
  })

  it('deriva a forma aleatória da tabela mesmo com uma forma escolhida previamente', () => {
    const hero = makeSheet('potion-polymorph')
    const sheet = deriveCharacter(hero)
    const source = { key: 'potion-polymorph', local: true }
    const frog = randomPotionForm(11)!
    const random = planItemUse(hero, sheet, { ...source, randomFace: 11 })
    expect(random.patch?.tracking?.potionForm).toBe(frog.id)
    expect(planItemUse(hero, sheet, { ...source, randomFace: 17, form: frog.id }).error).toBe('invalid')
    const unresolved = planItemUse(hero, sheet, { ...source, randomFace: 12, form: frog.id })
    expect(randomPotionForm(12)).toBeUndefined()
    expect(unresolved.error).toBeUndefined()
    expect(unresolved.patch?.tracking?.potionForm).toBeUndefined()
    expect(deriveCharacter({ ...hero, ...unresolved.patch }).gear.lines
      .find(({ key }) => key === 'potion-polymorph')?.quantity ?? 0).toBe(0)
  })

  it('registra uma cadeia de Potência sem avançar o Cd a partir de um dado extra', () => {
    const hero = { ...advancedPlayClass('alchemist', 4), tracking: {
      hp: 1, regenerationPotion: { id: 'potion-regeneration-i', die: 4 as const },
    } }
    const sheet = deriveCharacter(hero)
    const pool = damageDicePool(regenerationDamageRoll(sheet, 4))
    const rolls = [4, 4, 1]
    const [chain] = rollQuickDice(pool, () => rolls.shift()!).groups[0].dice
    expect(pool[0]).toMatchObject({ countdown: true, explosion: { from: 4, to: 4 } })
    expect(progressRegeneration(sheet, hero.tracking, chain)).toMatchObject({
      hp: 11, regenerationPotion: { die: 4 },
    })
    expect(progressRegeneration(sheet, hero.tracking, [4, 2, 1])).toBeUndefined()
    expect(progressRegeneration(sheet, hero.tracking, [4])).toBeUndefined()
    expect(progressRegeneration(sheet, hero.tracking, 1)).toMatchObject({ hp: 3, regenerationPotion: undefined })
  })

  it('fabrica a metade do preço com uma transação e mantém as cargas de varinhas independentes', () => {
    const hero = makeSheet('wand-of-missiles', 2)
    const choice = { id: 'dagger', quantity: 1 }
    const config = { choice, facilities: true, prerequisites: true, mana: 0 }
    hero.purchases.push({ id: 'materials', quantity: 1, materialValue: 750 })
    expect(planCraft(hero, deriveCharacter(hero), config).error).toBe('tools')
    hero.purchases.push({ id: 'blacksmithing-tools', quantity: 1 })
    const sheet = deriveCharacter(hero)
    expect(craftRequirements(hero, sheet, choice)?.materials).toBe(500)
    const craft = planCraft(hero, sheet, config)
    expect(craft.error).toBeUndefined()
    const crafted = { ...hero, ...craft.patch }
    const target = { item: 'wand-of-missiles', copy: 1 }
    const tracking = updateEquipmentState(crafted.tracking, target, { resources: { charges: 2 } })
    expect(itemCastingSource(deriveCharacter(crafted), readSheetTracking(tracking), target)?.charges).toBe(2)
    expect(itemCastingSource(deriveCharacter(crafted), tracking, { ...target, copy: 2 })?.charges).toBe(5)
  })
})
