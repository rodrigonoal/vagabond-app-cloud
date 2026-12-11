import { describe, expect, it } from 'vitest'
import { readCharacterBackup } from '@vagabond/domain/backup'
import { deriveCharacter } from '@vagabond/domain/character'
import { coin } from '@vagabond/domain/choices'
import type { Decisions } from '@vagabond/domain/choices'
import { handChoices, handLoadout, toggleHandItem } from '@vagabond/domain/gear-actions'
import { planInventoryChange, planRelicBond, planRitualDagger, startingFocusOffer } from '@vagabond/domain/sheet-inventory'
import { equipment } from '@vagabond/rulebook/gear'
import { serializeSheet } from '../apps/web/src/export/sheet'
import { buyer } from './fixtures/purchases'

const dagger = { item: 'dagger', copy: 1, grip: '1h' } as const
const wizard: Decisions = {
  ...buyer,
  heroClass: 'wizard',
  perks: { initial: { id: 'resourceful' } },
  spells: { 'class-1': 'burn', 'class-2': 'ward', 'class-3': 'sleep', 'class-4': 'light' },
  purchases: [{ id: 'dagger', quantity: 2 }, { id: 'trinket', quantity: 1 }, { id: 'playing-cards', quantity: 1 }],
}

describe('Conjuração e equipamento em mãos', () => {
  it('exige as duas mãos livres ou um Foco empunhado e contabiliza a mão ocupada', () => {
    expect(deriveCharacter(wizard).gear.castingEquipment).toMatchObject({ ready: true, focus: undefined })
    const armed = { ...wizard, weapons: [dagger] }
    const unready = deriveCharacter(armed)
    expect(unready.gear.castingEquipment).toMatchObject({ ready: false, focus: undefined })
    expect(unready.ready).toBe(true)

    const usingFocus = { ...armed, heldFocus: 'trinket' }
    const sheet = deriveCharacter(usingFocus)
    expect(sheet.gear).toMatchObject({ hands: 2, weaponSlots: 1, castingEquipment: { ready: true, focus: { key: 'trinket' } } })
    const hands = handLoadout(usingFocus, sheet.gear)
    expect(hands.left?.id).toBe('weapon:dagger|1|1h')
    expect(hands.right?.id).toBe('focus:trinket')
    expect(handChoices(sheet.gear, hands, 'right').map(({ id }) => id)).not.toContain('weapon:dagger|1|1h')
    const exported = JSON.parse(serializeSheet(usingFocus))
    expect(exported.escolhas.focoEmpunhado).toBe('trinket')
    expect(exported.inventario.itens.find(({ id }: { id: string }) => id === 'trinket').equipado).toBe(1)

    const overloaded = deriveCharacter({ ...usingFocus, weapons: [dagger, { ...dagger, copy: 2 }] })
    expect(overloaded.gear.castingEquipment?.ready).toBe(false)
    expect(overloaded.issues).toContainEqual(expect.objectContaining({ field: 'wielding', severity: 'error' }))
    const stored = deriveCharacter({ ...usingFocus, stored: { trinket: 1 } })
    expect(stored.gear.castingEquipment?.ready).toBe(false)
    expect(stored.issues).toContainEqual(expect.objectContaining({ field: 'held-focus', severity: 'error' }))
  })

  it('conta uma arma de duas mãos como Foco de um Cavaleiro Arcano', () => {
    const armed: Decisions = {
      ...wizard, heroClass: 'magus', spells: { 'class-1': 'burn', 'class-2': 'ward' },
      purchases: [{ id: 'longsword', quantity: 1 }], weapons: [{ item: 'longsword', copy: 1, grip: '2h' }],
    }
    expect(deriveCharacter(armed).gear).toMatchObject({ hands: 2, castingEquipment: { ready: true, focus: { key: 'longsword' } } })
  })

  it('só conta a adaga designada no ritual enquanto essa cópia estiver equipada', () => {
    const state = { ...wizard, perks: { initial: { id: 'athame' } }, ritualDagger: { item: 'dagger', copy: 2 }, weapons: [dagger] }
    expect(deriveCharacter(state).gear.castingEquipment?.ready).toBe(false)
    const holding = { ...state, weapons: [{ ...dagger, copy: 2 }] }
    expect(deriveCharacter(holding).gear.castingEquipment).toMatchObject({ ready: true, focus: { key: 'dagger' } })
    expect(JSON.parse(serializeSheet(holding)).escolhas.adagaRitual).toEqual({ item: 'dagger', copy: 2 })
  })

  it('separa só a Adaga Ritual, preserva o metal e devolve a anterior ao inventário comum', () => {
    const state: Decisions = { ...wizard, perks: { initial: { id: 'athame' } },
      purchases: [{ id: 'dagger', quantity: 1 }, { id: 'dagger', metal: 'silver', quantity: 2 }],
      weapons: [{ ...dagger, hand: 'left' }, { ...dagger, item: 'dagger@silver', copy: 2, hand: 'right' }],
      ritualDagger: { item: 'dagger', copy: 1, bound: true },
    }
    const before = deriveCharacter(state)
    expect(before.gear.inventoryLines.filter(({ item }) => item.weapon)).toMatchObject([
      { key: 'ritual-dagger', quantity: 1, relic: { power: 'loyalty', bound: true } },
      { key: 'dagger@silver', quantity: 2 },
    ])
    const transfer = planRitualDagger(before, 'dagger@silver', 2)
    if (transfer.error) throw new Error(transfer.error)
    const transferred: Decisions = { ...state, ...transfer.patch }
    const sheet = deriveCharacter(transferred)
    expect(sheet.gear.balance).toBe(before.gear.balance)
    expect(sheet.gear.occupied).toBe(before.gear.occupied)
    expect(sheet.gear.inventoryLines.filter(({ item }) => item.weapon)).toMatchObject([
      { key: 'dagger', quantity: 1 },
      { key: 'dagger@silver', quantity: 1 },
      { key: 'ritual-dagger@silver', quantity: 1, metal: { id: 'silver' }, relic: { bound: true } },
    ])
    expect(sheet.gear.attacks).toMatchObject([{ name: 'Adaga' }, { name: 'Adaga Ritual', ritualDagger: { bound: true } }])
    const loadout = handLoadout(transferred, sheet.gear)
    expect(toggleHandItem(sheet.gear, loadout, 'right', 'ritual-dagger@silver')?.weapons).toEqual([transferred.weapons[0]])
    const removed = planInventoryChange(transferred, sheet, { id: 'dagger', metal: 'silver', quantity: 0, carried: 0, dagger: 'common' })
    expect(removed.patch?.ritualDagger).toMatchObject({ item: 'dagger@silver', copy: 1 })
    const afterRemoval = deriveCharacter({ ...transferred, ...removed.patch })
    expect(afterRemoval.gear.inventoryLines.find(({ relic }) => relic)?.key).toBe('ritual-dagger@silver')
  })

  it('limita a três Relíquias vinculadas, incluindo a adaga recém-criada', () => {
    const books = [1, 2, 3].map((copy) => ({ item: 'spellbook', copy }))
    const state: Decisions = {
      ...wizard, perks: { initial: { id: 'athame' } }, purchases: [{ id: 'dagger', quantity: 2 }],
      tracking: { inventory: [{ id: 'spellbook', quantity: 3 }], boundRelics: books },
    }
    const sheet = deriveCharacter(state)
    expect(planRitualDagger(sheet, 'dagger', 1)).toEqual({ error: 'limit' })
    expect(planRelicBond(state, sheet, 'dagger', 1, true)).toEqual({ error: 'invalid' })
    const unbind = planRelicBond(state, sheet, 'spellbook', 3, false)
    if (unbind.error) throw new Error(unbind.error)
    const updated = { ...state, ...unbind.patch }
    const create = planRitualDagger(deriveCharacter(updated), 'dagger', 1)
    if (create.error) throw new Error(create.error)
    const bonded = { ...updated, ...create.patch }
    const result = deriveCharacter(bonded)
    expect(result.gear.relicBondCount).toBe(3)
    expect(planRelicBond(bonded, result, 'spellbook', 3, true)).toEqual({ error: 'limit' })
    expect(planRitualDagger(result, 'dagger', 2)).toMatchObject({ patch: { ritualDagger: { copy: 2, bound: true } } })
    expect(readCharacterBackup(serializeSheet(bonded))).toMatchObject({
      backup: { state: { ritualDagger: { bound: true }, tracking: { boundRelics: books.slice(0, 2) } } },
    })
  })

  it('aceita um baralho somente com Cartomagia', () => {
    const state = { ...wizard, heldFocus: 'playing-cards', weapons: [dagger] }
    expect(deriveCharacter(state).gear.castingEquipment?.ready).toBe(false)
    const cardistry = { ...state, perks: { initial: { id: 'cardistry' } } }
    expect(deriveCharacter(cardistry).gear).toMatchObject({ hands: 2, weaponSlots: 1, castingEquipment: { ready: true, focus: { key: 'playing-cards' } } })
  })

  it('equipa qualquer baralho como arma arremessável com Cartomagia', () => {
    const state: Decisions = { ...wizard, perks: { initial: { id: 'cardistry' } },
      purchases: [{ id: 'tarot-cards', quantity: 1 }], weapons: [{ item: 'tarot-cards', copy: 1, grip: '1h' }] }
    const { gear, castingSkill } = deriveCharacter(state)
    expect(gear.castingEquipment).toMatchObject({ ready: true, focus: { key: 'tarot-cards' } })
    const attack = gear.attacks.find(({ id }) => id === 'tarot-cards-1')
    expect(attack).toMatchObject({ damage: 'd4', critic: 19, skills: [{ id: castingSkill }] })
    expect(attack?.properties.map(({ id }) => id)).toEqual(['keen', 'thrown'])
    expect(deriveCharacter({ ...state, perks: { initial: { id: 'resourceful' } } }).issues)
      .toContainEqual(expect.objectContaining({ field: 'wielding', severity: 'error' }))
    const held = deriveCharacter({ ...state, weapons: [], heldFocus: 'tarot-cards' }).gear
    expect(held).toMatchObject({ hands: 1, castingEquipment: { ready: true, focus: { key: 'tarot-cards' } } })
    expect(held.attacks.map(({ id }) => id)).toContain('tarot-cards-1')
  })

  it('equipa frascos e bombas alquímicos que causam dano como armas arremessáveis', () => {
    const state: Decisions = { ...wizard, purchases: [{ id: 'alchemists-fire', quantity: 2 }, { id: 'potion-healing-i', quantity: 1 }],
      weapons: [{ item: 'alchemists-fire', copy: 1, grip: '1h' }] }
    const { gear, issues } = deriveCharacter(state)
    expect(issues.filter(({ field }) => field === 'wielding')).toEqual([])
    expect(gear.attacks.find(({ id }) => id === 'alchemists-fire-1')).toMatchObject({ damage: 'd6' })
    expect(gear.attacks.find(({ id }) => id === 'alchemists-fire-1')?.properties.map(({ id }) => id)).toContain('thrown')
    expect(gear.lines.find(({ key }) => key === 'potion-healing-i')?.item.weapon).toBeUndefined()
  })

  it('aceita instrumentos com Ressonância harmônica e aplica o custo em mãos', () => {
    const state: Decisions = {
      ...wizard, pack: 'musician', purchases: [], heldFocus: 'lute', trainings: { 0: 'performance', 1: 'detect' },
      perks: { initial: { id: 'harmonic-resonance' } },
    }
    const sheet = deriveCharacter(state)
    expect(sheet.gear).toMatchObject({ hands: 2, weaponSlots: 0, castingEquipment: { ready: true, focus: { key: 'lute' } } })
    expect(sheet.gear.castingEquipment?.focusOptions.map(({ line }) => line.key)).toEqual(['lute'])
  })

  it('permite empunhar cada instrumento do catálogo sem conceder Conjuração', () => {
    const music = equipment.filter(({ category }) => category === 'Música')
    expect(music).toHaveLength(14)
    const state = { ...buyer, purchases: music.map(({ id }) => ({ id, quantity: 1 })) }
    const before = deriveCharacter(state).gear
    const loadout = handLoadout(state, before)
    for (const { id } of music) {
      const patch = toggleHandItem(before, loadout, 'left', id)
      if (id === 'sheet-music-book') {
        expect(patch).toBeUndefined()
        continue
      }
      const next = { ...state, ...patch }
      const { gear } = deriveCharacter(next)
      expect(gear.heldInstrument?.line.key).toBe(id)
      expect(gear.castingEquipment).toBeUndefined()
      expect(gear.hands).toBe(['flute', 'hunting-horn', 'trumpet'].includes(id) ? 1 : 2)
    }
  })

  it('toca instrumentos de uma mão junto com um Foco e libera as duas mãos ao guardar o alaúde', () => {
    const state: Decisions = {
      ...wizard, pack: 'basic', purchases: ['trinket', 'flute', 'lute'].map((id) => ({ id, quantity: 1 })),
      heldFocus: 'trinket', focusHand: 'right',
    }
    const before = deriveCharacter(state).gear
    const playing = { ...state, ...toggleHandItem(before, handLoadout(state, before), 'left', 'flute') }
    const { gear } = deriveCharacter(playing)
    expect(gear).toMatchObject({ hands: 2, castingEquipment: { ready: true, focus: { key: 'trinket' } } })
    const restored = readCharacterBackup(serializeSheet(playing))
    expect(restored).toMatchObject({
      backup: { character: { gear: { hands: 2, heldInstrument: { line: { key: 'flute' } } } },
        state: { heldInstrument: 'flute', instrumentHand: 'left', heldFocus: 'trinket', focusHand: 'right' } },
    })
    const twoHanded = { ...playing, ...toggleHandItem(gear, handLoadout(playing, gear), 'right', 'lute') }
    const withLute = deriveCharacter(twoHanded)
    expect(handLoadout(twoHanded, withLute.gear)).toMatchObject({ left: { id: 'instrument:lute' }, right: { id: 'instrument:lute' } })
    expect(withLute.gear.castingEquipment).toMatchObject({ ready: false, focus: undefined })
    const stored = planInventoryChange(twoHanded, withLute, { id: 'lute', quantity: 1, carried: 0 })
    expect(stored.error).toBeUndefined()
    expect(deriveCharacter({ ...twoHanded, ...stored.patch }).gear.hands).toBe(0)
  })

  it('verifica a magia élfica em classes sem Conjuração própria', () => {
    const state: Decisions = { ...buyer, weapons: [dagger], purchases: [{ id: 'dagger', quantity: 1 }] }
    expect(deriveCharacter(state).gear.castingEquipment).toBeUndefined()
    expect(deriveCharacter({ ...state, ancestry: 'elf' }).gear.castingEquipment?.ready).toBe(false)
  })
})

describe('Compra rápida de Foco na criação', () => {
  const entertainer: Decisions = { ...wizard, pack: 'entertainer', purchases: [], weapons: [{ item: 'shortsword', grip: '1h', copy: 1, hand: 'right' }] }

  it('compra uma unidade por 50 pratas e equipa sem tirar a espada curta', () => {
    const before = deriveCharacter(entertainer)
    const offer = startingFocusOffer(entertainer, before)
    expect(offer?.price).toBe(50 * coin.silver)
    const updated = { ...entertainer, ...offer?.patch }
    const after = deriveCharacter(updated)
    expect(updated.purchases).toEqual([{ id: 'trinket', quantity: 1 }])
    expect(after.gear.balance).toBe(before.gear.balance - 50 * coin.silver)
    expect(after.gear.castingEquipment).toMatchObject({ ready: true, focus: { key: 'trinket' } })
    expect(handLoadout(updated, after.gear)).toMatchObject({ left: { id: 'focus:trinket' }, right: { id: 'weapon:shortsword|1|1h' } })
    expect(startingFocusOffer(updated, after)).toBeUndefined()
  })

  it('usa a mão livre antes de substituir um item', () => {
    const state = { ...entertainer, weapons: [{ item: 'shortsword', grip: '1h', copy: 1, hand: 'left' }] } satisfies Decisions
    const result = startingFocusOffer(state, deriveCharacter(state))
    expect(result?.patch).toMatchObject({ weapons: state.weapons, heldFocus: 'trinket', focusHand: 'right' })
  })

  it.each([
    ['sem pacote', { pack: '' }],
    ['pouco saldo', { pack: 'knight' }],
    ['não conjurador', { ...buyer, pack: 'entertainer' }],
    ['Foco no pacote', { pack: 'fortune-teller' }],
    ['Foco guardado', { pack: 'basic', purchases: [{ id: 'trinket', quantity: 1 }], stored: { trinket: 1 } }],
    ['voz como Foco', { ancestry: 'harpy' }],
    ['instrumento como Foco', { pack: 'musician', trainings: { 0: 'performance' }, perks: { initial: { id: 'harmonic-resonance' } } }],
  ] satisfies [string, Partial<Decisions>][])('não oferece compra: %s', (_, patch) => {
    const state = { ...entertainer, ...patch }
    expect(startingFocusOffer(state, deriveCharacter(state))).toBeUndefined()
  })
})
