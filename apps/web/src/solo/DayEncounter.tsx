import { useState } from 'react'
import { Dices } from 'lucide-react'
import { rollQuickDice } from '@vagabond/domain/quick-roll'
import { useT } from '../sheet/language'
import type { Text } from './catalog'
import { CheckDice } from './CheckDice'
import { dayEncounterDice, dayNpc, dayNpcLots, dayNpcOutcome, hasRoomForRecruit, prompt, wildernessResult, wildernessTerrain } from './engine'
import type { Command, SoloState } from './engine'
import { huntTerrainNames } from './hunting'
import { t4Disposition, t4Offers, t4Source } from './icemark-npc-encounters'
import { LuckReroll } from './LuckReroll'
import type { RerollLuck } from './LuckReroll'
import { rollRecruit } from './recruits'
import type { HeroLink } from './PlayArea'

export function DayEncounter({ state, heroes, headingId, send, reroll }: {
  state: SoloState; heroes: HeroLink[]; headingId: string; send: (command: Command) => Promise<boolean>; reroll: RerollLuck
}) {
  const t = useT()
  const localize = ([pt, en]: Text) => t(pt, en)
  const [busy, setBusy] = useState(false)
  const [selected, choose] = useState('')
  const [note, setNote] = useState('')
  const p = state.pending!
  const npc = dayNpc(state)
  const outcome = dayNpcOutcome(state)
  const dice = dayEncounterDice(state)
  const members = heroes.filter(hero => state.party.includes(hero.id) && (hero.hp ?? 0) > 0)
  const holder = members.find(hero => hero.id === selected) ?? members[0]
  const actors = members.flatMap(hero => hero.influence != null ? [{ id: hero.id, name: hero.name, difficulty: hero.influence }] : [])
  const title = prompt(state)?.title ?? ['Encontro por terreno', 'Terrain encounter']
  const origin = p.wildernessFollowup && wildernessResult(state)
  const terrain = wildernessTerrain(state)
  const lots = dayNpcLots(state)
  const canTrade = lots.some(lot => !lot.guided)
  const needsHolder = !dice && (outcome === 'toll' || outcome === 'gift' || canTrade)
  const amount = p.npc?.detail
  const offer = npc?.key && t4Offers[npc.key]
  const reply = async (command: Command) => {
    setBusy(true)
    try { return await send(command) } finally { setBusy(false) }
  }
  const resolve = (action: Extract<Command, { type: 'npcResolve' }>['action']) => reply({ type: 'npcResolve', action,
    ...(action === 'pay' || action === 'gift' ? { hero: holder?.id } : {}),
    ...(action === 'pay' || action === 'gift' || action === 'heal' ? { key: 't4-' + crypto.randomUUID() } : {}),
    ...(action === 'leave' && note.trim() ? { note } : {}) })
  const rollLabel = dice?.step === 'terrain' ? t('Rolar encontro da T2 · d10', 'Roll T2 encounter · d10')
    : dice?.step === 'identity' ? t('Sortear grupo e disposição da T4', 'Draw T4 group and disposition')
      : dice?.step === 'stock' ? t('Sortear mercadoria · ', 'Draw stock · ') + dice.table + ' · d100'
      : dice?.step === 'toll' ? t('Rolar pedágio · d10', 'Roll toll · d10')
        : dice?.step === 'reaction' ? t('Rolar reação após o diálogo · d6', 'Roll reaction after dialogue · d6')
          : dice?.step === 'gift' ? t('Rolar rações · d6', 'Roll rations · d6')
            : dice?.step === 'heal' ? t('Rolar cura · d10', 'Roll healing · d10')
              : dice?.step === 'name' ? t('Identificar o inimigo nomeado · d10', 'Identify the named enemy · d10')
                : t('Compor o bando', 'Fill the warband') + ' · ' + (dice?.count ?? 1) + 'd10'
  return <section className="solo-procedure" aria-labelledby={headingId}>
    <h2 id={headingId} tabIndex={-1}>{t(title[0]!, title[1]!)}</h2>
    {origin && <p className="quiet">{t('A busca trouxe um encontro da T2.', 'The search led to a T2 encounter.')} · {t(...origin.title)} · #{origin.number}</p>}
    {p.wildernessFollowup?.npcRerolls && p.face === undefined ? <p role="status">
      {t('O d10 indicou um NPC. Role de novo para descobrir a ameaça.', 'The d10 indicated an NPC. Roll again to discover the threat.')}
    </p> : null}
    {!npc && terrain && <p>{localize(huntTerrainNames[terrain])} · {p.face === 2 ? 'T4' : 'T2'}</p>}
    {npc && <p>{npc.count} {t('pessoas', 'people')} · {localize(t4Disposition[npc.disposition])}<br /><small>{t4Source}</small></p>}
    {npc && !p.npc?.decision && outcome !== 'fight' && (actors.length > 0 || p.check) && <CheckDice
      kind="npcInfluence" actors={actors} roll={p.check}
      fixedMode={npc.disposition === 'friendly' ? 'favor' : npc.disposition === 'hostile' || npc.disposition === 'unfriendly' ? 'hinder' : 'normal'}
      label={t('Rolar Influência', 'Roll Influence')} onRoll={roll => reply({ type: 'checkRoll', roll })} />}
    {npc && !p.check && !actors.length && <p>{t('Vincule uma ficha apta a testar Influência.', 'Link a character sheet able to check Influence.')}</p>}
    {npc && !p.npc?.decision && !p.npc?.detail && <LuckReroll state={state} heroes={heroes} reroll={reroll} />}
    {p.npc?.stockMiss !== undefined && <p role="status">{t('A tabela não tem mercadoria para o resultado ', 'The table lists no stock for result ')}
      {p.npc.stockMiss}. {t('Role novamente.', 'Roll again.')}</p>}
    {dice && !p.luckReroll && <div className="solo-actions">
      <button type="button" className="button solo-primary" disabled={busy} onClick={() => {
        const faces = rollQuickDice([{ sides: dice.sides, count: dice.count }]).groups[0]!.dice.map(chain => chain[0]!)
        void reply(faces.length === 1 ? { type: 'roll', face: faces[0]! } : { type: 'rollPool', faces })
      }}><Dices size={16} aria-hidden="true" />{rollLabel}</button>
      {p.face === undefined && !p.wildernessFollowup && <button className="text-button solo-cancel" type="button" onClick={() => void reply({ type: 'cancel' })}>
        {t('Voltar às ações', 'Back to actions')}</button>}
    </div>}
    {!dice && !p.luckReroll && outcome && <div className="solo-skill-context">
      {outcome === 'toll' && <p>{t('Exigem ', 'They demand ')}{amount} {t('pratas para liberar a passagem.', 'silver to let you pass.')}</p>}
      {outcome === 'gift' && <p>{t('Oferecem ', 'They offer ')}{amount} {t('rações à companhia.', 'rations to the company.')}</p>}
      {outcome === 'heal' && <p>{t('Oferecem cura de até ', 'They offer up to ')}{amount} {t('PV por integrante.', 'HP of healing per member.')}</p>}
      {outcome === 'invite' && <p>{t('Uma pessoa oferece companhia para a próxima viagem.', 'A traveler offers to join the company.')}</p>}
      {outcome === 'offer' && offer && <><p>{localize(offer)}</p>
        {!canTrade && !p.npc?.trades?.length && <label className="field">{t('Anotar o acordo', 'Record the agreement')}
          <textarea maxLength={1000} value={note} onChange={event => setNote(event.currentTarget.value)} />
        </label>}
      </>}
      {needsHolder && members.length > 1 && <label className="field">{outcome === 'toll' ? t('Quem paga?', 'Who pays?')
        : outcome === 'gift' ? t('Quem guarda as rações?', 'Who carries the rations?') : t('Quem negocia?', 'Who trades?')}
        <select value={holder?.id ?? ''} onChange={event => choose(event.currentTarget.value)}>
          {members.map(hero => <option key={hero.id} value={hero.id}>{hero.name}</option>)}
        </select>
      </label>}
      <div className="solo-actions">
        {lots.map(lot => lot.guided ? <p key={lot.key}>{localize(lot.name)} · {lot.silver} {t('pratas', 'silver')}. {localize(lot.description)}</p> :
          <button key={lot.key} type="button" className="button" disabled={busy || !holder || lot.sell === 'rations' && !holder.rations}
          onClick={() => holder && void reply({ type: 'npcTrade', hero: holder.id, lot: lot.key, key: 't4-' + crypto.randomUUID() })}>
          {lot.sell ? t('Vender ', 'Sell ') : t('Comprar ', 'Buy ')}{(lot.quantity ?? 1) > 1 && lot.quantity + ' × '}{localize(lot.name)}
          {' · '}{lot.silver} {t('pratas', 'silver')}</button>)}
        {outcome === 'toll' && <>
          <button type="button" className="button solo-primary" disabled={busy || !holder} onClick={() => void resolve('pay')}>{t('Pagar pedágio', 'Pay toll')}</button>
          <button type="button" className="button" disabled={busy} onClick={() => void resolve('fight')}>{t('Recusar e lutar', 'Refuse and fight')}</button>
        </>}
        {outcome === 'gift' && <button type="button" className="button solo-primary" disabled={busy || !holder} onClick={() => void resolve('gift')}>
          {t('Receber rações', 'Receive rations')}</button>}
        {outcome === 'heal' && <button type="button" className="button solo-primary" disabled={busy} onClick={() => void resolve('heal')}>
          {t('Aceitar cura', 'Accept healing')}</button>}
        {outcome === 'invite' && hasRoomForRecruit(state) && <button type="button" className="button solo-primary" disabled={busy}
          onClick={() => void reply({ type: 'recruitSearch', draw: rollRecruit(actors.length ? members.find(hero => hero.id === p.check?.actor)?.ancestry ?? 'dwarf' : 'dwarf', crypto.randomUUID()) })}>
          {t('Conhecer quem fez o convite', 'Meet the traveler')}</button>}
        {outcome !== 'toll' && outcome !== 'fight' && <button type="button" className="button" disabled={busy} onClick={() => void resolve('leave')}>
          {t('Seguir viagem', 'Continue traveling')}</button>}
      </div>
    </div>}
  </section>
}
