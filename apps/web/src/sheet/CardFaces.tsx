import {
  BellRing, BookOpen, Castle, createLucideIcon, Crown, Droplets, Flame, Flower2,
  Footprints, Globe, Heart, KeyRound, Lamp, Moon, Scale, Shield, Skull, Star,
  Sun, Sword, Wand, WandSparkles, Wine,
} from 'lucide-react'
import type { Card } from '@vagabond/domain/card-draw'
import { useLanguage, useT } from './language'

const FortuneWheel = createLucideIcon('FortuneWheel', [
  ['circle', { cx: '12', cy: '12', r: '8', key: 'rim' }],
  ['circle', { cx: '12', cy: '12', r: '2', key: 'hub' }],
  ['path', { d: 'M12 4v6m0 4v6M4 12h6m4 0h6M6.3 6.3l4.3 4.3m2.8 2.8 4.3 4.3m0-11.4-4.3 4.3m-2.8 2.8-4.3 4.3', key: 'spokes' }],
])
const HangedMan = createLucideIcon('HangedMan', [
  ['path', { d: 'M5 3h14m-7 0v5l-3 3m3-3v7m-5-3 5 3 5-3', key: 'figure' }],
  ['circle', { cx: '12', cy: '18', r: '2.5', key: 'head' }],
])
const Pentacle = createLucideIcon('Pentacle', [
  ['circle', { cx: '12', cy: '12', r: '9', key: 'rim' }],
  ['path', { d: 'm12 5 4.4 13.2L5 10h14L7.6 18.2 12 5Z', key: 'star' }],
])

const arcanaFaces = [
  ['0', Footprints], ['I', WandSparkles], ['II', BookOpen], ['III', Flower2],
  ['IV', Crown], ['V', KeyRound], ['VI', Heart], ['VII', Shield],
  ['VIII', Sword], ['IX', Lamp], ['X', FortuneWheel], ['XI', Scale],
  ['XII', HangedMan], ['XIII', Skull], ['XIV', Droplets], ['XV', Flame],
  ['XVI', Castle], ['XVII', Star], ['XVIII', Moon], ['XIX', Sun],
  ['XX', BellRing], ['XXI', Globe],
] as const

const minorSuits = { wands: Wand, cups: Wine, swords: Sword, pentacles: Pentacle } as const

export function DeckBack() {
  return <svg className="card-deck-back" viewBox="0 0 42 39" fill="none" stroke="currentColor"
    strokeWidth="1.25" strokeLinejoin="round" aria-hidden="true">
    <rect x="3" y="6" width="21" height="28" rx="3" transform="rotate(-13 14 20)" />
    <rect x="16" y="6" width="21" height="28" rx="3" transform="rotate(13 27 20)" />
    <rect className="card-deck-back-face" x="10.5" y="3" width="21" height="32" rx="3" />
    <rect x="13.5" y="6" width="15" height="26" rx="1.5" />
    <path d="M21 12l5 7-5 7-5-7 5-7Z M21 17v4 M19 19h4" />
  </svg>
}

export function CardFaces({ cards, tarot, compact = false }: {
  cards: readonly Card[]; tarot: boolean; compact?: boolean
}) {
  const language = useLanguage()
  return <ol className="card-drawer-results" data-compact={compact || undefined}>
    {cards.map((card) => {
      const prefix = card.id.split('-')[0]
      const major = prefix === 'major' ? arcanaFaces[Number(card.rank)] : undefined
      const Symbol = major?.[1] ?? minorSuits[prefix as keyof typeof minorSuits]
      const rank = major?.[0] ?? card.rank
      return <li key={card.id} className="drawn-card" data-card-id={card.id}
        data-face={major ? 'major' : tarot ? 'minor' : 'playing'} data-suit={major ? undefined : prefix}
        aria-label={card[language]} title={card[language]}>
        <span className="drawn-card-corner" aria-hidden="true">{rank}{!tarot && <small>{card.suit}</small>}</span>
        <span className="drawn-card-symbol" aria-hidden="true">{Symbol ? <Symbol strokeWidth={1.45} /> : card.suit}</span>
        <span className="drawn-card-corner" aria-hidden="true">{rank}{!tarot && <small>{card.suit}</small>}</span>
        {tarot && <span className="drawn-card-name" aria-hidden="true">{card[language]}</span>}
      </li>
    })}
  </ol>
}

export function RecentCardFaces({ cards, tarot }: { cards: readonly Card[]; tarot: boolean }) {
  const t = useT()
  const lead = tarot ? 6 : 8
  const rest = cards.slice(lead)
  return <section className="card-drawer-recent" aria-label={t('Último sorteio', 'Latest draw')}>
    <div className="quick-dice-result" aria-live="polite">
      <CardFaces cards={cards.slice(0, lead)} tarot={tarot} />
      {rest.length > 0 && <details>
        <summary>{t('Mais cartas do último sorteio', 'More from the latest draw')} · {rest.length}</summary>
        <CardFaces cards={rest} tarot={tarot} />
      </details>}
    </div>
  </section>
}
