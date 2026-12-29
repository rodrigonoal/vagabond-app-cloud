import { useEffect, useId, useRef, useState } from 'react'
import ClickAwayListener from '@mui/material/ClickAwayListener'
import { RotateCcw, X } from 'lucide-react'
import { cardCatalog, cardDeckKey, drawCards, shuffleCards } from '@vagabond/domain/card-draw'
import type { DrawPile, SavedCardDecks, carriedCardDecks } from '@vagabond/domain/card-draw'
import { itemById } from '@vagabond/domain/gear'
import { displayName, useLanguage, useT } from './language'
import { CardFaces, DeckBack, RecentCardFaces } from './CardFaces'
import { CardDeck } from './PackIndicators'
import { CompactStepper } from './CompactStepper'
import { ChoiceField, ChoiceOption, Selection } from './Selection'
import { floatingUtilityEvent, openFloatingUtility } from './floating-utility'
import './quick-dice.css'
import './card-drawer.css'

type Deck = ReturnType<typeof carriedCardDecks>[number]

export function CardDrawer({ decks, saved, onChange, alongsideDice }: {
  decks: readonly Deck[]; saved?: SavedCardDecks; onChange: (key: string, pile: DrawPile) => void; alongsideDice?: boolean
}) {
  const t = useT()
  const language = useLanguage()
  const id = useId()
  const launcher = useRef<HTMLButtonElement>(null)
  const closeButton = useRef<HTMLButtonElement>(null)
  const [open, setOpen] = useState(false)
  const [selection, setSelection] = useState('')
  const [copies, setCopies] = useState<Record<string, number>>({})
  const [majorOnly, setMajorOnly] = useState(false)
  const [count, setCount] = useState(1)
  const deck = decks.find(({ key }) => key === selection) ?? decks[0]
  const copy = deck ? Math.min(copies[deck.key] ?? 1, deck.copies) : 1
  const tarot = deck?.id === 'tarot-cards'
  const kind = tarot ? majorOnly ? 'major' : 'tarot' : 'playing'
  const key = deck && cardDeckKey(deck.key, copy, kind)
  const pile = key ? saved?.[key] : undefined
  const remaining = cardCatalog[kind].length - (pile?.drawn ?? 0)
  const quantity = Math.min(count, remaining)
  const cards = new Map(cardCatalog[kind].map((card) => [card.id, card]))
  const lookup = (ids: string[]) => ids.flatMap((id) => cards.get(id) ?? [])
  const previousCount = pile ? pile.drawn - pile.last : 0
  const recent = pile ? lookup(pile.order.slice(previousCount, pile.drawn)) : []
  const previous = pile ? lookup(pile.order.slice(0, previousCount)) : []
  const close = () => {
    setOpen(false)
    launcher.current?.focus({ preventScroll: true })
  }

  useEffect(() => {
    const dismiss = (event: Event) => {
      if ((event as CustomEvent).detail !== 'cards') setOpen(false)
    }
    window.addEventListener(floatingUtilityEvent, dismiss)
    return () => window.removeEventListener(floatingUtilityEvent, dismiss)
  }, [])
  useEffect(() => {
    setCount(1)
  }, [key, open])
  useEffect(() => {
    if (open) closeButton.current?.focus({ preventScroll: true })
  }, [open])

  if (!deck || !key) return null
  return <ClickAwayListener mouseEvent="onMouseDown" onClickAway={() => setOpen(false)}>
    <div className="quick-dice card-drawer" data-alongside={alongsideDice || undefined} onKeyDown={(event) => {
      if (event.key !== 'Escape' || !open) return
      event.stopPropagation()
      close()
    }} onBlur={(event) => {
      if (event.relatedTarget?.closest('.choice-popup, .MuiPopover-root:has(.choice-popup)')) return
      if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) setOpen(false)
    }}>
      <button ref={launcher} type="button" className="quick-dice-launcher" aria-label={t('Sorteador de cartas', 'Card drawer')}
        aria-haspopup="dialog" aria-expanded={open} aria-controls={open ? id : undefined} onClick={() => {
          if (open) close()
          else { openFloatingUtility('cards'); setOpen(true) }
        }}><CardDeck size={21} aria-hidden="true" /><span className="dice-nav-label">{t('Cartas', 'Cards')}</span></button>
      {open && <section id={id} role="dialog" aria-labelledby={id + '-title'} className="quick-dice-panel">
        <header className="quick-dice-heading">
          <h2 id={id + '-title'}><CardDeck size={20} aria-hidden="true" />{t('Sortear cartas', 'Draw cards')}</h2>
          <button type="button" className="icon-action" aria-label={t('Embaralhar', 'Reshuffle')} title={t('Embaralhar', 'Reshuffle')}
            onClick={() => onChange(key, shuffleCards(kind))}><RotateCcw size={17} aria-hidden="true" /></button>
          <button ref={closeButton} type="button" className="icon-action" aria-label={t('Fechar sorteador', 'Close card drawer')}
            onClick={close}><X size={18} aria-hidden="true" /></button>
        </header>
        <div className="quick-dice-options">
          {decks.length > 1 && <ChoiceField label={t('Baralho', 'Deck')}>
            <Selection value={deck.key} onChange={setSelection}>
              {decks.map((option) => <ChoiceOption key={option.key} value={option.key}>
                {displayName(language, itemById.get(option.id)!)}{option.copies > 1 && ' × ' + option.copies}
              </ChoiceOption>)}
            </Selection>
          </ChoiceField>}
          {deck.copies > 1 && <label className="card-drawer-copy">
            {t('Cópia', 'Copy')}
            <input type="number" min={1} max={deck.copies} value={copy} onChange={(event) => {
              const next = event.target.valueAsNumber
              if (Number.isSafeInteger(next) && next >= 1 && next <= deck.copies) {
                setCopies((prior) => ({ ...prior, [deck.key]: next }))
              }
            }} />
          </label>}
          {tarot && <label className="check-field"><input type="checkbox" checked={majorOnly}
            onChange={(event) => setMajorOnly(event.target.checked)} />{t('Só Arcanos Maiores', 'Major Arcana only')}</label>}
          <div className="card-drawer-quantity">
            <div className="card-drawer-stock">
              <DeckBack />
              <span role="status"><small>{t('Restantes', 'Remaining')}</small> <strong>{remaining}</strong> / {cardCatalog[kind].length}</span>
            </div>
            <div role="group" aria-label={t('Quantidade de cartas', 'Number of cards')}>
              <CompactStepper label={t('Cartas para sortear', 'Cards to draw')} value={quantity}
                decreaseLabel={t('Diminuir cartas', 'Draw fewer cards')} increaseLabel={t('Aumentar cartas', 'Draw more cards')}
                onDecrease={quantity > 1 ? () => setCount(quantity - 1) : undefined}
                onIncrease={quantity < remaining ? () => setCount(quantity + 1) : undefined} />
            </div>
          </div>
          {remaining === 0 && <p className="quiet">{t('Baralho esgotado. Embaralhe para começar de novo.', 'Deck exhausted. Reshuffle to start again.')}</p>}
          {recent.length > 0 && <RecentCardFaces key={key + '/' + pile?.drawn} cards={recent} tarot={tarot} />}
          {previous.length > 0 && <details key={key} className="card-drawer-history">
            <summary>{t('Cartas anteriores', 'Earlier cards')} · {previous.length}</summary>
            <CardFaces cards={previous} tarot={tarot} compact />
          </details>}
        </div>
        <footer className="quick-dice-footer">
          <button type="button" className="quick-dice-roll" disabled={!quantity} onClick={() => {
            const next = drawCards(pile ?? shuffleCards(kind), quantity)
            if (next) onChange(key, next)
          }}><CardDeck size={17} aria-hidden="true" />{t('Sortear', 'Draw')}</button>
        </footer>
      </section>}
    </div>
  </ClickAwayListener>
}
