import { useState } from 'react'
import Button from '@mui/material/Button'
import { deriveCharacter } from '@vagabond/domain/character'
import { handChoices, handIds, handLoadout } from '@vagabond/domain/gear-actions'
import { changeLeagueHand, type HandChange } from './hero-hands'
import { money } from '@vagabond/domain/choices'
import { leagueScrollId, itemById, metalById } from '@vagabond/domain/gear'
import type { GmToken } from '@vagabond/domain/gm-table'
import { currentResources } from '@vagabond/domain/sheet-tracking'
import { recoverCopies } from './recovered-gear'
import { displayName, useLanguage, useT } from '../sheet/language'
import { containerRecipient } from './exploration-containers'
import { explorationActorAt } from './exploration-access'
import { stockItemKey } from './expedition-stock'
import type { ContainerCommand, ExplorationContainer } from './exploration-containers'
import type { PartySave } from './party-save'

export function ContainerSearch({ party, container, hero, submit }: {
  party: PartySave; container: ExplorationContainer; hero: number; submit: (command: ContainerCommand) => boolean
}) {
  const t = useT()
  if (container.opened) return null
  if (container.disarmed) return <p role="status">{t('Armadilha desarmada.', 'Trap disarmed.')}</p>
  if (container.sprung) return <p role="status">{t('Armadilha já acionada.', 'Trap already triggered.')}</p>
  if (container.searched) return <p role="status">{container.trap
    ? t('Armadilha encontrada.', 'Trap found.') : t('Nenhuma armadilha encontrada.', 'No trap found.')}</p>
  return <Button variant="outlined" disabled={!explorationActorAt(party, container.token, hero)}
    onClick={() => submit({ kind: 'container-search', hero, token: container.token })}>
    {t('Procurar armadilhas · 1 Cena', 'Search for traps · 1 Scene')}
    {!party.exploration?.conclusion && t(' · +1 segmento', ' · +1 segment')}
  </Button>
}

export function LeagueContainer({ party, container, marker, hero, submit, openHeroSheet, chooseHero, equip }: {
  party: PartySave; container: ExplorationContainer; marker: GmToken; hero: number; submit: (command: ContainerCommand) => boolean
  openHeroSheet?: () => void
  chooseHero: (id: number) => void
  equip: (change: HandChange) => boolean
}) {
  const t = useT()
  const language = useLanguage()
  const [received, setReceived] = useState<{ name: string; coins: number; balance: number } | {
    name: string; item: string; key: string; quantity: number; equipped?: string; hero: number
  }>()
  const [picked, setPicked] = useState('')
  const [quantity, setQuantity] = useState(1)
  const recipient = containerRecipient(party, container.token, hero)
  const handBlocked = !recipient && (explorationActorAt(party, container.token, hero)?.sheet.gear.hands ?? 0) >= 2
  const stacks = container.items.flatMap(entry => {
    const key = stockItemKey(entry)
    const metal = entry.metal && metalById.get(entry.metal)
    const name = displayName(language, itemById.get(entry.id)!) + (metal ? ' · ' + displayName(language, metal) : '')
    const tracked = container.preserved?.filter(row => row.item === key) ?? []
    const ordinary = entry.quantity - tracked.length
    return [
      ...tracked.map(({oil, state}, index) => {
        const traits = [oil && displayName(language, itemById.get(oil)!),
          state?.armorWear && t('Desgaste ', 'Wear ') + state.armorWear,
          state?.goldDie !== undefined && t('Ouro Cd', 'Gold Cd') + state.goldDie].filter(Boolean)
        return { entry, key: key + ':' + index, index, available: 1,
          label: name + ' · ' + (traits.join(' · ') || '#' + (index + 1)) }
      }),
      ...(ordinary ? [{ entry, key, index: tracked.length ? -1 : undefined, available: ordinary, label: name }] : []),
    ]
  })
  const stack = stacks.find(s => s.key === picked) ?? stacks[0]
  const item = stack?.entry
  const stock = received && 'key' in received ? received : undefined
  const gear = stock?.hero === hero ? recipient?.sheet.gear : undefined
  const held = stock && gear?.lines.find(line => line.key === stock.key)
  const hands = gear && recipient && handLoadout(recipient.hero.choices, gear)
  const validQuantity = item && Number.isSafeInteger(quantity) && quantity > 0 && quantity <= stack.available
  const receipt = item && validQuantity && recipient
    ? recoverCopies(recipient.hero.choices, recipient.sheet, { ...item, quantity }, container.preserved, stack.index) : undefined
  const projected = recipient && receipt && !receipt.error
    ? deriveCharacter({ ...recipient.hero.choices, ...receipt.patch }).gear : undefined
  const error = receipt?.error === 'capacity' ? t('A carga do herói está cheia.', 'The Hero cannot carry this much.')
    : receipt?.error ? t('Não foi possível guardar este item na carga.', 'This item could not be added to the Hero’s inventory.') : undefined
  const empty = !container.coins && !container.items.length && !container.unresolved?.length
  const balance = recipient && currentResources(recipient.sheet, recipient.hero.choices.tracking).currency
  const format = (amount: number) => money(amount, language === 'en')
  const nearby = (!recipient || error) && (!container.opened || !empty)
    ? party.heroes.flatMap(member => {
      if (member.id === hero) return []
      const other = containerRecipient(party, container.token, member.id)
      if (!other) return []
      if (container.opened && item && validQuantity && !container.coins &&
        recoverCopies(member.choices, other.sheet, { ...item, quantity }, container.preserved, stack.index).error) return []
      return [other]
    }) : []
  const name = marker.name.trim() || t('Recipiente', 'Container')

  return <section className="league-combat-controls league-cache" aria-label={name}>
    <h3>{name} · {marker.x + 1}, {marker.y + 1}</h3>
    {received && <p role="status" className="league-receipt">
      <strong>{received.name}</strong> · {'coins' in received
        ? <>+{format(received.coins)} · {t('Saldo', 'Balance')} {format(received.balance)}</>
        : <>+{received.quantity} {received.item}
          {held && <> · {t('Total', 'Total')}
            {received.item !== displayName(language, held.item) && ' ' + displayName(language, held.item)} ×{held.carried}</>}
          {gear && <> · {t('Carga', 'Load')} {gear.occupied}/{gear.capacity}</>}
          {received.equipped && <> · {received.equipped}</>}
        </>}
    </p>}
    {stock && !stock.equipped && container.recovery && hands && recipient && gear && <div className="league-party-actions">
      {handIds.map(hand => {
        if (hands[hand]) return null
        const weapon = handChoices(gear, hands, hand, stock.key).find(option => option.kind === 'weapon' && option.hands === 1)
        if (!weapon || !changeLeagueHand(recipient.hero, hand, weapon.id)) return null
        const label = hand === 'left' ? t('Mão esquerda', 'Left hand') : t('Mão direita', 'Right hand')
        return <Button key={hand} variant="outlined" onClick={() => {
          if (equip({ hero, hand, item: weapon.id })) setReceived({ ...stock, equipped: label })
        }}>{t('Equipar', 'Equip')} · {label} · {t('Grátis', 'Free')}</Button>
      })}
    </div>}
    {item?.id === leagueScrollId && container.opened && <p>{t('Arma +1 · Use na Ficha do herói ou no equipamento em Llerirell.',
      'Weapon +1 · Use on the Hero sheet or in Equipment in Llerirell.')}</p>}
    {!recipient && (!container.opened || !empty) && <p className="quiet">{t('O herói precisa estar ao alcance e ter uma mão livre.',
      'The Hero needs to be within reach and have a free hand.')}</p>}
    {(!container.opened || !empty) && handBlocked && openHeroSheet && <Button variant="outlined" aria-haspopup="dialog" onClick={openHeroSheet}>
      {t('Liberar uma mão', 'Free a hand')}
    </Button>}
    {!!nearby.length && <div className="league-party-actions">
      {nearby.map(other => <Button key={other.hero.id} variant="outlined" onClick={() => chooseHero(other.hero.id)}>
        {t('Ao alcance', 'In reach')} · {other.hero.choices.name} · {t('Carga', 'Load')} {other.sheet.gear.occupied}/{other.sheet.gear.capacity}
      </Button>)}
    </div>}
    {!container.opened ? <Button variant="contained" disabled={!recipient} onClick={() =>
      submit({ kind: 'container-open', hero, token: container.token })}>{container.searched && container.trap
        ? t('Abrir mesmo assim', 'Open anyway') : t('Abrir recipiente', 'Open container')}</Button>
      : empty ? container.recovery ? null : <p role="status">{t('Recipiente vazio.', 'Empty container.')}</p> : <>
        {!!container.unresolved?.length && <p role="status">
          {t('Achados ainda indisponíveis no inventário', 'Finds not yet available in the inventory')} · {container.unresolved.join(', ')}
        </p>}
        {!!container.coins && <>
          {recipient && balance !== undefined && <p className="quiet">{recipient.hero.choices.name} · {t('Saldo', 'Balance')} {format(balance)} → {format(balance + container.coins)}</p>}
          <Button variant="contained" disabled={!recipient} onClick={() => {
            if (!recipient || !container.coins || balance === undefined) return
            if (submit({ kind: 'container-coins', hero, token: container.token })) {
              setReceived({ name: recipient.hero.choices.name, coins: container.coins, balance: balance + container.coins })
            }
          }}>
            {t('Recolher moedas', 'Take coins')} · {format(container.coins)}
          </Button>
        </>}
        {item && <>
          <div className="league-cache-stack">
            <label className="field">{t('Item', 'Item')}
              <select value={stack.key} onChange={(event) => {
                setPicked(event.target.value)
                setQuantity(1)
              }}>
                {stacks.map(option => <option key={option.key} value={option.key}>
                  {option.label} · ×{option.available}
                </option>)}
              </select>
            </label>
            <label className="field">{t('Quantidade', 'Quantity')}
              <input type="number" min={1} max={stack.available} value={quantity || ''} onChange={(event) => setQuantity(Number(event.target.value))} />
            </label>
          </div>
          {recipient && <p className="quiet" role="status">{recipient.hero.choices.name} · {t('Carga', 'Load')} {recipient.sheet.gear.occupied ?? '—'}
            {projected && projected.occupied !== recipient.sheet.gear.occupied && ` → ${projected.occupied ?? '—'}`} / {recipient.sheet.gear.capacity ?? '—'}</p>}
          {validQuantity && <small>{t('Restam deste item', 'Left in stack')} · {stack.available - quantity}
            {stacks.length > 1 && ' · ' + t('Outros itens', 'Other items') + ' ×' +
              stacks.reduce((sum, entry) => sum + (entry === stack ? 0 : entry.available), 0)}</small>}
          {error && <p className="quiet" role="status">{error}</p>}
          <Button variant="contained" disabled={!receipt || !!receipt.error} onClick={() => {
            if (recipient && submit({ kind: 'container-item', hero, token: container.token, item: stockItemKey(item), quantity, index: stack.index })) {
              setReceived({ hero, name: recipient.hero.choices.name, item: stack.index === undefined ? displayName(language, itemById.get(item.id)!) : stack.label, key: stockItemKey(item), quantity })
              setQuantity(1)
            }
          }}>{t('Recolher item', 'Take item')}</Button>
        </>}
      </>}
  </section>
}
