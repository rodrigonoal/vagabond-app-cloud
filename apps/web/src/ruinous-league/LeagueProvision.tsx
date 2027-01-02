import { useState } from 'react'
import Button from '@mui/material/Button'
import { deriveCharacter } from '@vagabond/domain/character'
import { coin, money } from '@vagabond/domain/choices'
import { transmutationValue } from '@vagabond/domain/sheet-inventory'
import { currentResources } from '@vagabond/domain/sheet-tracking'
import { gearDescriptionsEn } from '@vagabond/rulebook/gear-en'
import { alchemyItems } from '@vagabond/rulebook/magic'
import { contains } from '../sheet/controls'
import { alchemyDescription } from '../sheet/FormulaText'
import { displayName, useLanguage, useT } from '../sheet/language'
import { PlayDialog } from '../sheet/PlayDialog'
import type { UseCost } from './alchemy'
import type { PartyHero, PartySave } from './party-save'
import { gaseous } from './potion-time'
import { depositOptions, provisionParty, provisionPlan, recallLimit, supplyOptions, type Provision } from './provision'

type Props = {
  hero: PartyHero
  available?: (kind: Provision['kind'], cost: UseCost) => boolean
  dazed?: boolean
  commit: (request: Provision & { cost: UseCost }) => boolean
}

export function TravelProvision({ hero, party, save }: {
  hero: PartyHero; party: PartySave; save: (party: PartySave) => boolean
}) {
  return <LeagueProvision hero={hero} commit={request => {
    const next = provisionParty(party, request)
    return !!next && save(next)
  }} />
}

export function LeagueProvision(props: Props) {
  const { hero } = props
  const t = useT()
  const [open, setOpen] = useState<Provision['kind']>()
  const [message, setMessage] = useState('')
  if (hero.fallen || hero.choices.tracking?.wildShape || gaseous(hero)) return null
  const sheet = deriveCharacter(hero.choices)
  const recall = sheet.countPerk('resourceful') > 0
  const sink = sheet.features.some(f => f.id === 'gold-sink')
  if (!recall && !sink) return null
  const title = (kind: Provision['kind']) => kind === 'resourceful' ? t('Sempre preparado', 'Resourceful') : t('Transmutação mercantil', 'Gold Sink')
  const launch = (kind: Provision['kind']) => <Button className="league-provision-launch" variant="outlined" aria-haspopup="dialog"
    onClick={() => { setOpen(kind); setMessage('') }}>{title(kind)}</Button>
  return <>
    {recall && launch('resourceful')}
    {sink && launch('gold-sink')}
    {message && <small role="status">{message}</small>}
    {open && <SupplyChoice {...props} title={title(open)} kind={open} close={result => {
      setOpen(undefined)
      if (result) setMessage(result)
    }} />}
  </>
}

function SupplyChoice({ hero, kind, title, available, dazed, close, commit }: Props & {
  kind: Provision['kind']; title: string; close: (receipt?: string) => void
}) {
  const language = useLanguage()
  const t = useT()
  const [amounts, setAmounts] = useState<Record<string, number>>({})
  const [query, setQuery] = useState('')
  const [picked, setSelected] = useState('')
  const [failed, setFailed] = useState(false)
  const { choices } = hero
  const sheet = deriveCharacter(choices)
  const { luck } = currentResources(sheet, choices.tracking)
  const price = (value: number) => money(value, language === 'en')
  const recall = kind === 'resourceful'
  const stock = recall ? [] : depositOptions(hero)
  const deposits = stock.flatMap(({ line }) => amounts[line.key] ? [{ key: line.key, quantity: amounts[line.key] }] : [])
  const limit = recall ? recallLimit : stock.reduce((total, { line }) =>
    total + (transmutationValue(line, amounts[line.key], choices.rulings) ?? 0), 0)
  const options = supplyOptions(hero, limit).map(entry => ({ ...entry, name: displayName(language, entry.item) }))
    .filter(({ name }) => contains(name, query)).sort((a, b) => a.name.localeCompare(b.name, language))
  const selected = options.length === 1 && query.trim() ? options[0].item.id : picked
  const result = options.find(o => o.item.id === selected)
  const request: Provision = recall ? { kind, hero: hero.id, item: selected } : { kind, hero: hero.id, item: selected, deposits }
  const plan = result && provisionPlan(hero, request)
  const after = plan && 'hero' in plan ? deriveCharacter(plan.hero.choices) : undefined
  const paid = recall || !!result && result.price > coin.gold
  const supply = alchemyItems.find(entry => entry.id === selected)
  const description = supply ? alchemyDescription(supply, language === 'en') :
    result && (language === 'en' ? gearDescriptionsEn[selected] : result.item.description)
  const costs: UseCost[] = available ? (['move', 'action'] as const).filter(cost => available(kind, cost)) : ['action']
  const count = (gear: typeof sheet.gear) => gear.lines.find(line => line.item.id === selected && !line.metal)?.carried ?? 0
  const finish = (cost: UseCost) => {
    if (!result || !after) return
    if (!commit({ ...request, cost })) return setFailed(true)
    close(choices.name + ' · ' + result.name + ' ' + count(sheet.gear) + ' → ' + count(after.gear) + (paid ? t(' · −1 Sorte', ' · −1 Luck') : ''))
  }
  return <PlayDialog title={title} open mechanic="craft" className="league-provision" onClose={() => close()} footer={<>
    <div role="status">
      <strong>{choices.name} · {t('Sorte', 'Luck')} {luck}{paid && !!luck && ' → ' + (luck - 1)}</strong>
      {' · '}{t('Carga', 'Load')} {sheet.gear.occupied}{after && ' → ' + after.gear.occupied}/{after?.gear.capacity ?? sheet.gear.capacity}
      {result && <div>{result.name} {count(sheet.gear)}{after && ' → ' + count(after.gear)}
        {' · '}{price(result.price)}{!recall && ' / ' + price(limit)}
        {!recall && result.price < limit && t(' · Sem troco', ' · No change')}</div>}
      {!costs.length ? <div>{t('Sem Ação ou Movimento disponível.', 'No Action or Move available.')}</div>
        : paid && !luck ? <div>{t('Precisa de 1 Sorte.', 'Requires 1 Luck.')}</div>
        : plan && 'error' in plan && <div>{plan.error === 'capacity' ? t('Libere espaço na carga.', 'Free up pack space.')
          : t('Não é possível usar esse item agora.', 'Cannot use that item now.')}</div>}
      {failed && <div role="alert">{t('Falha ao salvar. Tente de novo.', 'Save failed. Try again.')}</div>}
    </div>
    {costs.map(cost => <Button key={cost} disabled={!after} onClick={() => finish(cost)}
      variant={cost === 'action' && costs.length === 2 ? 'outlined' : 'contained'}>
      {!available ? recall ? t('Lembrar · 1 Sorte', 'Recall · 1 Luck') : t('Transmutar', 'Transmute')
        : cost === 'action' ? t('Usar · 1 Ação', 'Use · 1 Action')
          : dazed ? t('Movimento e Ação', 'Move and Action') : t('Pular Movimento', 'Skip Move')}
    </Button>)}
  </>}>
    {recall ? <p>{t('Gaste 1 Sorte para tirar da mochila um item de até 50 pratas.', 'Spend 1 Luck to recall one item worth up to 50 silver.')}</p> : <>
      <p>{t('Troque itens da carga por um único item. Acima de 1 ouro, o novo item custa 1 Sorte.',
        'Exchange carried gear for one item. If the new item is worth over 1 gold, spend 1 Luck.')}</p>
      <details open className="league-deposits">
        <summary>{t('Depositar', 'Deposit')} · {price(limit)}</summary>
        {stock.map(({ line, max }) => {
          const name = displayName(language, line.item) + (line.metal ? ' · ' + displayName(language, line.metal) : '')
          const quantity = amounts[line.key] ?? 0
          const set = (next: number) => {
            setAmounts({ ...amounts, [line.key]: Math.min(max, Math.max(0, Math.floor(next))) })
            setSelected('')
          }
          return <div key={line.key}>
            <span>{name} ×{line.carried}
              <small>{price(transmutationValue(line, quantity || 1, choices.rulings) ?? 0)}
                {max < line.carried && t(' · Equipado ou vinculado', ' · Equipped or bound')}</small></span>
            {!!max && <div>
              <Button variant="outlined" disabled={!quantity} aria-label={t('Devolver', 'Return') + ' · ' + name}
                onClick={() => set(quantity - 1)}>−</Button>
              <input aria-label={t('Quantidade', 'Quantity') + ' · ' + name} type="number" min={0} max={max}
                value={quantity || ''} placeholder="0" onChange={event => set(Number(event.currentTarget.value))} />
              <Button variant="outlined" disabled={quantity >= max} aria-label={t('Depositar', 'Deposit') + ' · ' + name}
                onClick={() => set(quantity + 1)}>+</Button>
            </div>}
          </div>
        })}
        {!stock.length && <small>{t('Nenhum item com preço conhecido.', 'No item with a known price.')}</small>}
      </details>
    </>}
    {!available && <small>{t('Sem gastar Cena ou Jornada.', 'No Scene or Shift spent.')}</small>}
    <label className="field">{t('Buscar no catálogo', 'Search catalog')}
      <input type="search" disabled={!limit} value={query} onChange={e => { setQuery(e.target.value); setSelected('') }} />
    </label>
    <label className="field league-buyer">{t('Escolher item', 'Choose item')}
      <select value={selected} disabled={!options.length} onChange={e => { setSelected(e.target.value); setFailed(false) }}>
        <option value="">{limit ? options.length ? t('Opções', 'Options') + ' · ' + options.length : t('Nenhum resultado', 'No results')
          : t('Deposite primeiro', 'Deposit first')}</option>
        {options.map(o => <option key={o.item.id} value={o.item.id}>{o.name} · {price(o.price)}</option>)}
      </select>
    </label>
    {description && <p>{description}</p>}
  </PlayDialog>
}
