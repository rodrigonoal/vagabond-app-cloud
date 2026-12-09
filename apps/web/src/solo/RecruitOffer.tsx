import { useMemo, useRef, useState } from 'react'
import { Dices, UserRoundPlus } from 'lucide-react'
import { coin, money } from '@vagabond/domain/choices'
import { itemById } from '@vagabond/domain/gear'
import { useLanguage, useT } from '../sheet/language'
import { createRecruit, hireReceipt, recruitFee, rollRecruit } from './recruits'
import type { RecruitOffer as Offer } from './recruits'
import type { Command } from './engine'
import { isFeyAncestry } from './icemark-wilderness'
import type { HeroLink } from './PlayArea'

export type AcceptRecruit = (offer: string, payer?: string) => Promise<boolean>

export function RecruitOffer({ offer, captain, party, reputation, tavern, send, accept }: {
  offer?: Offer; captain?: HeroLink; party: HeroLink[]; reputation: number; tavern: boolean
  send: (command: Command) => Promise<boolean>; accept: AcceptRecruit
}) {
  const t = useT()
  const english = useLanguage() === 'en'
  const [payer, setPayer] = useState('')
  const [saving, setSaving] = useState(false)
  const busy = useRef(false)
  const candidate = useMemo(() => offer && createRecruit(offer), [offer])
  const fee = offer?.silver ?? recruitFee(reputation)
  const paid = offer && party.some(hero => hero.rewardReceipts?.includes(hireReceipt(offer.id)))
  const wallet = party.filter(hero => hero.hp !== 0 && hero.currency != null)
  const payerId = wallet.find(hero => hero.id === payer && hero.currency! >= fee * coin.silver)?.id
    ?? wallet.find(hero => hero.currency! >= fee * coin.silver)?.id ?? ''
  const submit = async (action: () => Promise<boolean>) => {
    if (busy.current) return
    busy.current = true
    setSaving(true)
    try { await action() }
    finally { busy.current = false; setSaving(false) }
  }
  const search = () => {
    if (captain?.ancestry) void submit(() => send({ type: 'recruitSearch', draw: rollRecruit(captain.ancestry!, crypto.randomUUID()) }))
  }

  if (!offer) return <div className="solo-recruit-search">
    {tavern && <p>{t('Uma Jornada (6 h) de busca apresenta um candidato. Se aceitar, a taxa de ingresso será de ',
      'A Shift (6 h) of searching reveals one candidate. The joining fee is ')}
      <strong>{fee} {t('pratas', 'silver')}</strong>.</p>}
    {tavern && !captain?.ancestry && <p>{t('A ficha de quem lidera a companhia precisa estar disponível.',
      'The company leader’s sheet needs to be available.')}</p>}
    <button className="button solo-primary" type="button" disabled={saving || !captain?.ancestry} onClick={search}>
      {tavern ? <Dices size={16} aria-hidden="true" /> : <UserRoundPlus size={16} aria-hidden="true" />}
      {tavern ? t('Buscar candidato · 6 h', 'Search for a recruit · 6 h') : t('Conhecer o possível aliado', 'Meet the potential ally')}
    </button>
  </div>

  if (!candidate) return <div className="solo-recruit-search">
    <p role="status">{t('A ficha do candidato não pôde ser criada. Você pode encerrar a busca.', 'The candidate’s sheet could not be created. You can end the search.')}</p>
    <button className="button" type="button" disabled={saving || paid} onClick={() => void submit(() => send({ type: 'recruitDecline', offer: offer.id }))}>
      {t('Recusar candidato', 'Decline candidate')}
    </button>
  </div>

  const named = 'kind' in offer
  if (named && isFeyAncestry(captain?.ancestry)) return <div className="solo-recruit-search">
    <p>{t('Baraldak agradece o resgate e se despede da companhia liderada por alguém feérico.',
      'Baraldak thanks his rescuers and bids farewell to the company led by a Fey captain.')}</p>
    <button className="button solo-primary" type="button" disabled={saving}
      onClick={() => void submit(() => send({ type: 'recruitDecline', offer: offer.id }))}>{t('Seguir viagem', 'Continue traveling')}</button>
  </div>

  const { character, choices } = candidate
  const gear = choices.purchases.map(({ id, quantity }) => {
    const item = itemById.get(id)
    return (english ? item?.original : item?.name) + (quantity > 1 ? ' × ' + quantity : '')
  }).join(' · ')

  return <section className="solo-recruit" aria-label={t('Proposta de recrutamento', 'Recruitment offer')}>
    <header>
      <div>
        <h3>{choices.name}</h3>
        <p>{english ? character.ancestry?.original : character.ancestry?.name} · {english ? character.heroClass?.original : character.heroClass?.name}
          {' · '}{t('Nível', 'Level')} {character.level}</p>
      </div>
      <strong>{fee ? fee + ' ' + t('pratas', 'silver') : t('Convite gratuito', 'Free invitation')}</strong>
    </header>
    <p>{t(...candidate.quirk)}</p>
    <dl>
      <div><dt>{t('Pontos de vida', 'Hit points')}</dt><dd>{named ? (offer.hp + ' / ' + character.hp) : character.hp}</dd></div>
      <div><dt>{t('Armadura', 'Armor')}</dt><dd>{character.gear.armorRating}</dd></div>
      <div><dt>{t('Equipamento', 'Equipment')}</dt><dd>{gear}</dd></div>
    </dl>
    <p className="quiet">{named ? t('A ficha de Baraldak mantém os PV que restaram após a luta.', 'Baraldak’s sheet keeps the HP he had left after the fight.') : tavern ? t('A busca já consumiu uma Jornada. A taxa é única. Ao aceitar, a ficha do aliado entra na Companhia.',
      'The search spent a Shift. The fee is paid once. Accept to add the ally’s sheet to the Company.')
      : t('Ao aceitar, a ficha do aliado entra na Companhia e a conversa consome uma Cena.',
        'Accept to add the ally’s sheet to the Company and spend one Scene on the conversation.')}</p>
    {fee > 0 && !paid && <label className="field">{t('Quem paga a taxa?', 'Who pays the fee?')}
      <select value={payerId} onChange={event => setPayer(event.currentTarget.value)}>
        {!payerId && <option value="">{t('Saldo insuficiente', 'Insufficient funds')}</option>}
        {wallet.map(hero => <option key={hero.id} value={hero.id} disabled={hero.currency! < fee * coin.silver}>
          {hero.name} · {money(hero.currency!, english)}
        </option>)}
      </select>
    </label>}
    {paid && <p role="status">{t('A taxa já foi registrada. Confirme para concluir a entrada do aliado.', 'The fee is recorded. Confirm to finish adding the ally.')}</p>}
    <div className="solo-actions">
      <button className="button solo-primary" type="button" disabled={saving || named && !captain?.ancestry || fee > 0 && !payerId && !paid}
        onClick={() => void submit(() => accept(offer.id, payerId || undefined))}>
        <UserRoundPlus size={16} aria-hidden="true" />{t('Adicionar à companhia', 'Add to the company')}
      </button>
      <button className="button" type="button" disabled={saving || paid} onClick={() => void submit(() => send({ type: 'recruitDecline', offer: offer.id }))}>
        {t('Recusar candidato', 'Decline candidate')}
      </button>
    </div>
    {'names' in offer && <details className="solo-guide-details">
      <summary>{t('Sorteios e regra de recrutamento', 'Recruitment dice and rules')}</summary>
      <p>{t('Nome', 'Name')} · d100 {offer.names.join(' / ')} · {t('Perfil', 'Profile')} d10 {offer.profile} · {t('Peculiaridade', 'Quirk')} d100 {offer.quirk}</p>
      <p>{t('Tabelas T21–T23 adaptadas à ficha de Vagabond.', 'Tables T21–T23 adapted to the Vagabond sheet.')}</p>
    </details>}
  </section>
}
