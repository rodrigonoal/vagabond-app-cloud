import { describe, expect, it } from 'vitest'
import { cardCatalog, cardDeckKey, carriedCardDecks, drawCards, shuffleCards } from '@vagabond/domain/card-draw'
import { deriveCharacter } from '@vagabond/domain/character'
import { readSheetTracking } from '@vagabond/domain/sheet-tracking'
import { buyer } from './fixtures/purchases'

describe('baralhos físicos', () => {
  it.each([['playing', 52], ['tarot', 78], ['major', 22]] as const)('compõe %s com %d cartas únicas', (kind, size) => {
    const cards = cardCatalog[kind]
    expect(cards).toHaveLength(size)
    expect(new Set(cards.map(({ id }) => id)).size).toBe(size)
    expect(cards.every(({ pt, en }) => pt && en)).toBe(true)
    if (kind === 'playing') {
      expect(cards.filter(({ red }) => red)).toHaveLength(26)
      expect(new Set(cards.map(({ suit }) => suit)).size).toBe(4)
    }
    if (kind === 'tarot') {
      expect(cards.filter(({ suit }) => !suit)).toEqual(cardCatalog.major)
      expect(new Set(cards.flatMap(({ suit }) => suit ?? [])).size).toBe(4)
    }
  })

  it('mantém a ordem de sorteio, esgota a pilha e só volta ao início com embaralhamento explícito', () => {
    const initial = shuffleCards('playing', () => 0)
    const single = drawCards(initial, 1)!
    const multiple = drawCards(single, 3)!
    expect(multiple).toEqual({ order: initial.order, drawn: 4, last: 3 })
    expect(multiple.order.slice(1, 4)).toHaveLength(3)
    expect(new Set(multiple.order.slice(0, 4)).size).toBe(4)
    expect(drawCards(multiple, 49)).toBeUndefined()
    const exhausted = drawCards(multiple, 48)!
    expect(exhausted.drawn).toBe(52)
    expect(drawCards(exhausted, 1)).toBeUndefined()
    expect(drawCards(exhausted, 0)).toBeUndefined()
    const reset = shuffleCards('playing', (max) => max - 1)
    expect(reset.drawn).toBe(0)
    expect(reset.order).not.toEqual(exhausted.order)
    expect(initial.drawn).toBe(0)
  })

  it('identifica baralhos no inventário e conserva cópias e versões de tarô independentemente', () => {
    const purchases = [{ id: 'tarot-cards', quantity: 2 }, { id: 'marked-cards', quantity: 1 }, { id: 'dagger', quantity: 1 }]
    const gear = deriveCharacter({ ...buyer, purchases }).gear
    expect(carriedCardDecks(gear.inventoryLines).map(({ id, copies }) => [id, copies])).toEqual([
      ['marked-cards', 1], ['tarot-cards', 2],
    ])
    const full = cardDeckKey('tarot-cards', 1, 'tarot')
    const major = cardDeckKey('tarot-cards', 1, 'major')
    const second = cardDeckKey('tarot-cards', 2, 'tarot')
    const cardDecks = {
      [full]: drawCards(shuffleCards('tarot'), 2),
      [major]: drawCards(shuffleCards('major'), 1),
      [second]: shuffleCards('tarot'),
    }
    expect(readSheetTracking(JSON.parse(JSON.stringify({ hp: 4, cardDecks })))).toEqual({ hp: 4, cardDecks })
    expect(readSheetTracking({ hp: 4 })).toEqual({ hp: 4 })
    expect(readSheetTracking({ hp: 3, cardDecks: { [major]: cardDecks[full] } })).toEqual({ hp: 3 })
  })
})
