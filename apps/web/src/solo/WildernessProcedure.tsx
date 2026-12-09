import { useEffect, useRef, useState } from 'react'
import { Dices } from 'lucide-react'
import { coin } from '@vagabond/domain/choices'
import { rollQuickDice } from '@vagabond/domain/quick-roll'
import { useT } from '../sheet/language'
import { wandererPrice } from './icemark-wanderer'
import { hangingCages, krakuulRansom, shackledOffer } from './icemark-krakuul'
import { isTreantHand, leastAgileTraveler } from './icemark-treant-hand'
import { canFight } from './opposition'
import { MerchantRaidOffer } from './MerchantRaid'
import { DragonHunters } from './DragonHunters'
import { HollowTree } from './HollowTree'
import { BeggarsCircle, PackLossProcedure } from './PackLossProcedure'
import { HungryMireProcedure } from './HungryMireProcedure'
import { MerchantChestProcedure } from './MerchantChestProcedure'
import { HazardPreparation } from './HazardProcedure'
import { AnimalRescueProcedure } from './AnimalRescueProcedure'
import { BloodTrailProcedure } from './BloodTrailProcedure'
import { isBloodTrail } from './icemark-blood-trails'
import { WildernessSupply } from './WildernessSupply'
import { WolfMenaceOffer } from './WolfMenace'
import { WildernessConflict } from './WildernessConflict'
import { RoadMarket } from './RoadMarket'
import { FieldDispatchOffer } from './FieldDispatch'
import { LostChildOffer } from './LostChildEscort'
import { TreantOffer } from './TreantRequest'
import { hasWildernessMist, wildernessCaveChoice, wildernessConflictSpec, wildernessHazardSpec, wildernessResult, wildernessSupplySpec, wildernessTerrain } from './engine'
import type { RerollLuck } from './LuckReroll'
import { huntTerrainNames } from './hunting'
import type { Command, SoloState } from './engine'
import type { HeroLink } from './PlayArea'
import { isFeyAncestry, isGatheringEvent, scoutPrice, wildernessGatheringEvents } from './icemark-wilderness'

export function WildernessProcedure({ state, heroes, headingId, send, reroll }: {
  state: SoloState; heroes: HeroLink[]; headingId: string; send: (command: Command) => Promise<boolean>; reroll: RerollLuck
}) {
  const t = useT()
  const event = wildernessResult(state)
  const terrain = wildernessTerrain(state)
  const [name, setName] = useState('')
  const [note, setNote] = useState('')
  const [payer, setPayer] = useState('')
  const [championId, setChampion] = useState('')
  const [busy, setBusy] = useState(false)
  const heading = useRef<HTMLHeadingElement>(null)
  const eventNumber = event?.number
  useEffect(() => { if (eventNumber) heading.current?.focus() }, [eventNumber])
  const price = eventNumber === 106 ? krakuulRansom : eventNumber === 95 ? wandererPrice : scoutPrice
  const payers = heroes.filter(hero => (hero.currency ?? 0) >= price * coin.silver && (eventNumber !== 106 || canFight(hero)))
  const selectedPayer = payers.find(hero => hero.id === payer)?.id ?? payers[0]?.id
  const fey = heroes.some(hero => isFeyAncestry(hero.ancestry))
  const act = async (command: Command) => {
    if (busy) return
    setBusy(true)
    try { await send(command) } finally { setBusy(false) }
  }
  if (!event) return <section className="solo-procedure">
    <h2 id={headingId} tabIndex={-1}>{t('Encontro nas terras selvagens', 'Wilderness encounter')}</h2>
    <p>{terrain && t(huntTerrainNames[terrain][0], huntTerrainNames[terrain][1]) + ' · '}Icemark T16</p>
    <div className="solo-actions">
      <button type="button" className="button solo-primary" disabled={busy} onClick={() => {
        const faces = rollQuickDice([{ sides: 6, count: 2 }]).groups[0]!.dice.map(chain => chain[0]!)
        void act({ type: 'rollPool', faces })
      }}><Dices size={16} aria-hidden="true" />{t('Rolar encontro · d66', 'Roll encounter · d66')}</button>
      <button type="button" className="text-button solo-cancel" disabled={busy} onClick={() => void act({ type: 'cancel' })}>{t('Cancelar', 'Cancel')}</button>
    </div>
  </section>

  const openingTreant = isTreantHand(event.number) && !state.pending?.treantHand
  const travelers = openingTreant ? heroes.filter(canFight).sort((a, b) => state.party.indexOf(a.id) - state.party.indexOf(b.id)) : []
  const rescued = leastAgileTraveler(travelers)
  const greeted = rescued && (event.number === 115 ? state.iceguards?.includes(rescued.id) : isFeyAncestry(rescued.ancestry))
  const champions = event.number === 114 ? heroes.filter(canFight) : []
  const champion = champions.find(hero => hero.id === championId) ?? champions[0]
  const cave = wildernessCaveChoice(state)
  const hut = state.pending?.silentHut
  const gathering = isGatheringEvent(event.number) ? wildernessGatheringEvents[event.number] : undefined
  return <section className="solo-procedure">
    <div className="solo-procedure-header">
      <h2 id={headingId} tabIndex={-1} ref={heading}>{t(...event.title)}</h2>
      <small>T16{state.pending?.faces && ' · d66 ' + state.pending.faces.join('')} · {hut?.face ? '#120 · d6 ' + hut.face + ' → ' : ''}#{event.number} · p. {event.page}</small>
    </div>
    {openingTreant ? <>
      {rescued ? <p>{t('%s escorrega à beira de um barranco. Uma mão de madeira se estende e impede a queda.',
        '%s slips at the edge of a bank. A wooden hand reaches out and stops the fall.').replace('%s', rescued.name)}</p>
        : <p>{t('Vincule uma ficha apta com Reflexos para resolver o encontro.', 'Link an eligible character with a Reflex Save to resolve the encounter.')}</p>}
      <div className="solo-actions">
        <button type="button" className="button solo-primary" disabled={busy || !rescued || !greeted && rescued.influence == null}
          onClick={() => rescued && void act({ type: 'meetTreant', actor: rescued.id })}>
          {greeted ? t('Agradecer ao Treant', 'Thank the Treant') : t('Falar com o Treant', 'Speak to the Treant')}
        </button>
      </div>
    </> : event.number === 114 && !state.pending?.trialChampion ? <>
      <p>{t('Os Ulroks cercam a companhia. Um jovem desafia um dos viajantes para um duelo até a morte.',
        'The Ulroks surround the company. A youth challenges one of the travelers to a duel to the death.')}</p>
      {champion ? <label className="field">{t('Quem enfrenta o jovem Ulrok?', 'Who faces the young Ulrok?')}
        <select value={champion.id} disabled={busy} onChange={event => setChampion(event.currentTarget.value)}>
          {champions.map(hero => <option key={hero.id} value={hero.id}>{hero.name}</option>)}
        </select>
      </label> : <p>{t('Vincule uma ficha apta para o duelo.', 'Link an eligible character for the duel.')}</p>}
      <button type="button" className="button solo-primary" disabled={busy || !champion}
        onClick={() => champion && void act({ type: 'chooseUlrokChampion', hero: champion.id })}>{t('Escolher duelista', 'Choose duelist')}</button>
    </> : wildernessConflictSpec(state) ? <WildernessConflict state={state} heroes={heroes} send={send} reroll={reroll} />
      : event.number === 55 ? <TreantOffer state={state} heroes={heroes} send={send} />
      : event.number === 106 ? <>
        {state.shackledStrength ? <>
          <p>{t('A cena já foi resolvida. A companhia pode seguir viagem.',
            'This encounter was already resolved. The company can continue traveling.')}</p>
          <button type="button" className="button solo-primary" disabled={busy}
            onClick={() => void act({ type: 'resolveShackledStrength', decision: 'pass' })}>{t('Seguir viagem', 'Continue traveling')}</button>
        </> : <>
          <p>{t(...shackledOffer)}</p>
          {selectedPayer ? <label className="field">{t('Quem paga as 20 pratas?', 'Who pays the 20 silver?')}
            <select value={selectedPayer} onChange={event => setPayer(event.currentTarget.value)}>
              {payers.map(hero => <option key={hero.id} value={hero.id}>{hero.name}</option>)}
            </select>
          </label> : <p>{t('Nenhuma ficha apta tem 20 pratas disponíveis.', 'No eligible character has 20 silver available.')}</p>}
          <div className="solo-actions">
            <button type="button" className="button solo-primary" disabled={busy || !selectedPayer}
              onClick={() => selectedPayer && void act({ type: 'resolveShackledStrength', decision: 'free', hero: selectedPayer })}>
              {t('Pagar e libertar o Troll', 'Pay and free the Troll')}
            </button>
            <button type="button" className="button" disabled={busy || !selectedPayer}
              onClick={() => selectedPayer && void act({ type: 'resolveShackledStrength', decision: 'recruit', hero: selectedPayer })}>
              {t('Pagar e convidar para a companhia', 'Pay and invite him to join the company')}
            </button>
            <button type="button" className="button" disabled={busy}
              onClick={() => void act({ type: 'resolveShackledStrength', decision: 'decline' })}>
              {t('Recusar a oferta', 'Decline the offer')}
            </button>
          </div>
        </>}
      </>
      : event.number === 107 ? <>
        <p>{t(...hangingCages)}</p>
        <button type="button" className="button solo-primary" disabled={busy}
          onClick={() => void act({ type: 'confirm' })}>{t('Seguir viagem', 'Continue traveling')}</button>
      </>
      : event.number === 109 ? <WolfMenaceOffer state={state} heroes={heroes} send={send} reroll={reroll} />
      : event.number === 51 ? <LostChildOffer state={state} heroes={heroes} send={send} />
      : event.number === 30 ? <FieldDispatchOffer state={state} heroes={heroes} send={send} />
      : (event.number === 34 || event.number === 56) ? <RoadMarket state={state} heroes={heroes} send={send} />
      : event.number === 18 ? <>
        <p>{state.baraldakOutcome
          ? t('A trilha está silenciosa.', 'The trail is quiet.')
          : t('Gritos e uivos atravessam o ar. Algo aconteceu logo adiante.', 'Cries and howls cut through the air. Something happened just ahead.')}</p>
        <div className="solo-actions">
          {!state.baraldakOutcome && <button type="button" className="button solo-primary" disabled={busy}
            onClick={() => void act({ type: 'wildernessChoice', investigate: true })}>{t('Aproximar-se dos gritos', 'Approach the cries')}</button>}
          <button type="button" className="button" disabled={busy}
            onClick={() => void act({ type: 'wildernessChoice' })}>{t('Seguir viagem', 'Continue traveling')}</button>
        </div>
      </>
      : cave ? <>
        <p>{event.number === 80 ? t('Uma caverna pequena parece oferecer abrigo. Pode haver moradores lá dentro.',
          'A small cave looks like it could provide shelter. It may be inhabited.')
          : event.number === 23 ? t('Uma abertura estreita na rocha leva a uma caverna.', 'A narrow opening in the rock leads into a cave.')
          : cave.found ? t('O teste de Detecção revelou um poço encoberto no chão da gruta.', 'The Detect Check revealed a concealed shaft in the grotto floor.')
            : t('A queda de pedras cessou. A companhia procurou e não encontrou nada.', 'The rockfall stopped. The company searched and found nothing.')}</p>
        <div className="solo-actions">
          {event.number === 80 && <button type="button" className="button solo-primary" disabled={busy || !state.party.length}
            onClick={() => void act({ type: 'wildernessChoice', camp: true })}>{t('Acampar aqui', 'Camp here')}</button>}
          {cave.found && <button type="button" className={event.number === 80 ? 'button' : 'button solo-primary'} disabled={busy || !state.party.length}
            onClick={() => void act({ type: 'wildernessChoice', descend: true })}>
            {event.number === 80 ? t('Explorar a caverna', 'Explore the cave')
              : event.number === 23 ? t('Entrar pela abertura', 'Enter through the opening') : t('Descer pelo poço', 'Descend the shaft')}
          </button>}
          <button type="button" className="button" disabled={busy} onClick={() => void act({ type: 'wildernessChoice' })}>
            {cave.found && event.number === 73 ? t('Marcar e seguir viagem', 'Mark and continue traveling') : t('Seguir viagem', 'Continue traveling')}
          </button>
        </div>
      </>
      : wildernessSupplySpec(state) ? <WildernessSupply state={state} heroes={heroes} send={send} reroll={reroll} />
      : wildernessHazardSpec(state) ? <HazardPreparation state={state} heroes={heroes} send={send} />
      : event.number === 75 ? <MerchantRaidOffer state={state} send={send} />
      : event.number === 95 ? <>
        <p>{t('Um andarilho encapuzado oferece uma rota que evita ocorrências até o fim deste turno do dia. Ele pede 5 pratas.',
          'A hooded wanderer offers a route free of incidents until the end of this quarter. He asks for 5 silver.')}</p>
        <p>{t('Se recusar, cada hexágono aberto percorrido até lá provoca uma ocorrência.',
          'If you refuse, each open hex entered before then triggers an incident.')}</p>
        {selectedPayer ? <label className="field">{t('Quem paga?', 'Who pays?')}
          <select value={selectedPayer} disabled={busy} onChange={event => setPayer(event.currentTarget.value)}>
            {payers.map(hero => <option value={hero.id} key={hero.id}>{hero.name}</option>)}
          </select>
        </label> : <p className="quiet">{t('Nenhuma ficha da companhia tem 5 pratas.', 'No company sheet has 5 silver.')}</p>}
        <div className="solo-actions">
          <button type="button" className="button solo-primary" disabled={busy || !selectedPayer}
            onClick={() => void act({ type: 'wildernessChoice', payer: selectedPayer })}>{t('Pagar 5 pratas', 'Pay 5 silver')}</button>
          <button type="button" className="button" disabled={busy}
            onClick={() => void act({ type: 'wildernessChoice' })}>{t('Recusar o aviso', 'Decline the warning')}</button>
        </div>
      </>
      : event.number === 94 ? <>
        <p>{t('Duas pessoas encapuzadas oferecem pó rúnico por 5 pratas.', 'Two hooded figures offer rune dust for 5 silver.')}</p>
        <div className="solo-actions">
          <button type="button" className="button solo-primary" disabled={busy}
            onClick={() => void act({ type: 'inspectDustDealers' })}>{t('Ver a mercadoria', 'Inspect the goods')}</button>
          <button type="button" className="button" disabled={busy}
            onClick={() => void act({ type: 'wildernessChoice' })}>{t('Seguir viagem', 'Continue traveling')}</button>
        </div>
      </>
      : event.number === 101 ? <DragonHunters heroes={heroes} send={send} />
      : event.number === 103 ? <HollowTree state={state} heroes={heroes} send={send} />
      : event.number === 104 ? <BeggarsCircle state={state} heroes={heroes} send={send} />
      : event.number === 28 ? <>
        <p>{t('Galhos e espinhos puxam a carga enquanto a companhia abre caminho pela vegetação fechada.',
          'Branches and thorns snag the company’s gear as it pushes through dense undergrowth.')}</p>
        <PackLossProcedure state={state} heroes={heroes} send={send} />
        {state.pending?.packLoss && <div className="solo-actions">
          <button type="button" className="button solo-primary" disabled={busy} onClick={() => void act({ type: 'confirm' })}>
            {t('Concluir encontro', 'Finish encounter')}
          </button>
        </div>}
      </>
      : event.number === 70 ? <HungryMireProcedure state={state} heroes={heroes} send={send} reroll={reroll} />
      : event.number === 62 ? <MerchantChestProcedure state={state} heroes={heroes} send={send} />
      : (event.number === 44 || event.number === 68) ? <AnimalRescueProcedure state={state} heroes={heroes} send={send} reroll={reroll} hound={event.number === 68} />
      : isBloodTrail(event.number) ? <BloodTrailProcedure state={state} event={event.number} heroes={heroes} send={send} reroll={reroll} />
      : event.number === 120 ? <>
        <p>{t('Uma cabana silenciosa aparece entre as árvores. A chaminé está fria, e a porta está fechada.',
          'A silent hut stands among the trees. The chimney is cold and the door is shut.')}</p>
        <div className="solo-actions">
          {hut ? <button type="button" className="button solo-primary" disabled={busy}
            onClick={() => void act({ type: 'roll', face: rollQuickDice([{ sides: 6, count: 1 }]).groups[0]!.dice[0]![0]! })}>
            <Dices size={16} aria-hidden="true" />{t('Revelar o interior · d6', 'Reveal the interior · d6')}
          </button> : <>
            <button type="button" className="button solo-primary" disabled={busy} onClick={() => void act({ type: 'enterSilentHut' })}>
              {t('Entrar na cabana', 'Enter the hut')}
            </button>
            <button type="button" className="button" disabled={busy} onClick={() => void act({ type: 'wildernessChoice' })}>
              {t('Seguir viagem', 'Continue traveling')}
            </button>
          </>}
        </div>
      </>
      : gathering ? <>
        <p>{t(gathering.hint[0], gathering.hint[1])}</p>
        <div className="solo-actions">
          <button type="button" className="button solo-primary" disabled={busy}
            onClick={() => void act({ type: 'wildernessChoice', gather: true })}>{t('Ficar neste hexágono', 'Stay in this hex')}</button>
          <button type="button" className="button" disabled={busy}
            onClick={() => void act({ type: 'wildernessChoice' })}>{t('Seguir viagem', 'Continue traveling')}</button>
        </div>
      </> : event.number === 4 ? <>
        <p>{fey ? t('A floresta deixa a companhia passar graças à presença feérica.', 'The forest lets the company pass because it includes a Fey member.')
          : t('As trilhas desapareceram. Na próxima viagem, a Mesa sorteia o hexágono vizinho e encerra o avanço dessa Jornada ali.',
            'The paths vanished. On the next journey the table draws a neighboring hex, where travel for that Shift ends.')}</p>
        <button type="button" className="button solo-primary" disabled={busy}
          onClick={() => void act({ type: 'wildernessChoice', fey: fey ? true : undefined })}>{t('Continuar', 'Continue')}</button>
      </> : hasWildernessMist(state) ? <>
        <p>{t('Uma Névoa cobre o caminho. A companhia viaja com uma pessoa, então nenhum Sangue da Névoa aparece.',
          'Mist covers the path. The company is traveling alone, so no Mistbloods appear.')}</p>
        <button type="button" className="button solo-primary" disabled={busy}
          onClick={() => void act({ type: 'wildernessChoice' })}>{t('Continuar', 'Continue')}</button>
      </> : event.number === 41 ? <>
        <p>{t('Um arco coberto de teias desce sob as estátuas. Marque as ruínas no mapa para entrar agora ou voltar mais tarde.',
          'A web-covered arch leads down beneath the statues. Mark the ruins on the map to enter now or return later.')}</p>
        <div className="solo-inline">
          <label className="field">{t('Nome das ruínas (opcional)', 'Name of the ruins (optional)')}
            <input maxLength={80} value={name} onChange={event => setName(event.currentTarget.value)} />
          </label>
          <button type="button" className="button solo-primary" disabled={busy}
            onClick={() => void act({ type: 'wildernessChoice', name: name.trim() || undefined })}>{t('Marcar no mapa', 'Mark on the map')}</button>
        </div>
      </> : event.number === 125 ? <>
        <p>{t('Por 5 pratas, o guia evita testes de orientação até o fim do dia. Durante confrontos, fica de fora.',
          'For 5 silver, the scout handles orientation until the end of the day. The scout sits out any fights.')}</p>
        {selectedPayer && <label className="field">{t('Quem paga?', 'Who pays?')}
          <select value={selectedPayer} onChange={event => setPayer(event.currentTarget.value)}>
            {payers.map(hero => <option value={hero.id} key={hero.id}>{hero.name}</option>)}
          </select>
        </label>}
        {!selectedPayer && <p className="quiet">{t('A companhia precisa de uma ficha com 5 pratas disponíveis.', 'The company needs a sheet with 5 silver available.')}</p>}
        <div className="solo-actions">
          {selectedPayer && <button type="button" className="button solo-primary" disabled={busy}
            onClick={() => void act({ type: 'wildernessChoice', payer: selectedPayer })}>{t('Contratar por 5 pratas', 'Hire for 5 silver')}</button>}
          <button type="button" className="button" disabled={busy}
            onClick={() => void act({ type: 'wildernessChoice' })}>{t('Seguir sem o guia', 'Continue without the scout')}</button>
        </div>
      </> : <>
        <p>{t('Resolva o evento pela página indicada e registre o que aconteceu.', 'Resolve the event using the cited page and record what happened.')}</p>
        <label className="field">{t('O que aconteceu?', 'What happened?')}
          <textarea maxLength={1000} rows={3} value={note} onChange={event => setNote(event.currentTarget.value)} />
        </label>
        <button type="button" className="button solo-primary" disabled={busy || !note.trim()}
          onClick={() => void act({ type: 'wildernessChoice', note: note.trim() })}>{t('Registrar no Diário', 'Record in Journal')}</button>
      </>}
  </section>
}
