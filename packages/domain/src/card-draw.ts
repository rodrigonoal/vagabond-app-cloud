const cardDeckKinds = {
  'playing-cards': ['playing'],
  'marked-cards': ['playing'],
  'tarot-cards': ['tarot', 'major'],
} as const

type DeckItem = keyof typeof cardDeckKinds
type DeckKind = (typeof cardDeckKinds)[DeckItem][number]
export type Card = { id: string; pt: string; en: string; rank: string; suit?: string; red?: boolean }
export type DrawPile = { order: string[]; drawn: number; last: number }
export type SavedCardDecks = Record<string, DrawPile>

const playingSuits = [['spades', '♠', 'Espadas', 'Spades'], ['hearts', '♥', 'Copas', 'Hearts'],
  ['clubs', '♣', 'Paus', 'Clubs'], ['diamonds', '♦', 'Ouros', 'Diamonds']] as const
const ranks = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K']
const playing = playingSuits.flatMap(([id, suit, pt, en]) => ranks.map((rank) => ({
  id: id + '-' + rank.toLowerCase(), rank, suit, pt: rank + ' de ' + pt, en: rank + ' of ' + en,
  red: id === 'hearts' || id === 'diamonds',
})))
const arcana = [
  ['O Louco', 'The Fool'], ['O Mago', 'The Magician'], ['A Sacerdotisa', 'The High Priestess'],
  ['A Imperatriz', 'The Empress'], ['O Imperador', 'The Emperor'], ['O Hierofante', 'The Hierophant'],
  ['Os Enamorados', 'The Lovers'], ['O Carro', 'The Chariot'], ['A Força', 'Strength'],
  ['O Eremita', 'The Hermit'], ['A Roda da Fortuna', 'Wheel of Fortune'], ['A Justiça', 'Justice'],
  ['O Enforcado', 'The Hanged Man'], ['A Morte', 'Death'], ['A Temperança', 'Temperance'],
  ['O Diabo', 'The Devil'], ['A Torre', 'The Tower'], ['A Estrela', 'The Star'],
  ['A Lua', 'The Moon'], ['O Sol', 'The Sun'], ['O Julgamento', 'Judgement'], ['O Mundo', 'The World'],
] as const
const major = arcana.map(([pt, en], number) => ({ id: 'major-' + number, pt, en, rank: String(number) }))
const tarotSuits = [['wands', '♣', 'Paus', 'Wands'], ['cups', '♥', 'Copas', 'Cups'],
  ['swords', '♠', 'Espadas', 'Swords'], ['pentacles', '♦', 'Ouros', 'Pentacles']] as const
const tarotRanks = [
  ['A', 'Ás', 'Ace'], ['2', 'Dois', 'Two'], ['3', 'Três', 'Three'], ['4', 'Quatro', 'Four'],
  ['5', 'Cinco', 'Five'], ['6', 'Seis', 'Six'], ['7', 'Sete', 'Seven'], ['8', 'Oito', 'Eight'],
  ['9', 'Nove', 'Nine'], ['10', 'Dez', 'Ten'], ['P', 'Valete', 'Page'], ['N', 'Cavaleiro', 'Knight'],
  ['Q', 'Rainha', 'Queen'], ['K', 'Rei', 'King'],
] as const
const minor = tarotSuits.flatMap(([id, suit, pt, en]) => tarotRanks.map(([rank, rankPt, rankEn]) => ({
  id: id + '-' + rank.toLowerCase(), rank, suit, pt: rankPt + ' de ' + pt, en: rankEn + ' of ' + en,
})))
export const cardCatalog: Record<DeckKind, readonly Card[]> = { playing, tarot: [...major, ...minor], major }

export function deckItem(id: string): id is DeckItem {
  return Object.hasOwn(cardDeckKinds, id)
}

export function carriedCardDecks(lines: readonly { key: string; item: { id: string }; carried: number }[]) {
  return lines.flatMap(({ key, item, carried }) => {
    const id = item.id
    return deckItem(id) && carried > 0 ? [{ key, id, copies: carried }] : []
  })
}

export function cardDeckKey(item: string, copy: number, kind: DeckKind) {
  return item + '/' + copy + '/' + kind
}

function randomIndex(max: number) {
  const values = new Uint32Array(1)
  const limit = 0x100000000 - 0x100000000 % max
  do { crypto.getRandomValues(values) } while (values[0] >= limit)
  return values[0] % max
}

export function shuffleCards(kind: DeckKind, index = randomIndex): DrawPile {
  const order = cardCatalog[kind].map(({ id }) => id)
  for (let i = order.length - 1; i > 0; i--) {
    const j = index(i + 1)
    if (!Number.isInteger(j) || j < 0 || j > i) throw new RangeError('Card shuffle index out of bounds')
    const card = order[i]
    order[i] = order[j]
    order[j] = card
  }
  return { order, drawn: 0, last: 0 }
}

export function drawCards(pile: DrawPile, quantity: number): DrawPile | undefined {
  if (!Number.isSafeInteger(quantity) || quantity < 1 || quantity > pile.order.length - pile.drawn) return
  return { ...pile, drawn: pile.drawn + quantity, last: quantity }
}

function record(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

export function readCardDecks(value: unknown): SavedCardDecks | undefined {
  if (!record(value)) return
  const entries = Object.entries(value).flatMap(([key, pile]): [string, DrawPile][] => {
    const [item, copy, kind, extra] = key.split('/')
    if (!deckItem(item) || !/^[1-9]\d*$/.test(copy) || !Number.isSafeInteger(Number(copy)) || extra !== undefined
      || !(cardDeckKinds[item] as readonly string[]).includes(kind) || !record(pile) || !Array.isArray(pile.order)) return []
    const cards = cardCatalog[kind as DeckKind]
    const { order, drawn, last } = pile
    if (order.length !== cards.length) return []
    const ids = new Set(order)
    if (ids.size !== cards.length || !cards.every(({ id }) => ids.has(id))
      || typeof drawn !== 'number' || !Number.isSafeInteger(drawn) || drawn < 0 || drawn > ids.size
      || typeof last !== 'number' || !Number.isSafeInteger(last) || last < 0 || last > drawn || (drawn > 0 && last === 0)) return []
    return [[key, { order, drawn, last }]]
  })
  return entries.length ? Object.fromEntries(entries) : undefined
}
