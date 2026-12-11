import { Dices } from 'lucide-react'
import { skraethPoisonDagger, skulkrinTotem, vengefulHelmet } from '@vagabond/rulebook/gear'
import { useState } from 'react'
import { coin } from '@vagabond/domain/choices'
import { rollQuickDice } from '@vagabond/domain/quick-roll'
import { useLanguage, useT } from '../sheet/language'
import { assistedDifficulty, checkPassed, checkTotal } from './checks'
import { CheckDice } from './CheckDice'
import { PhysicalDungeonDice } from './DungeonPassages'
import { calendar, retreatDestinations, wildernessConflictDice, wildernessConflictOutcome, wildernessConflictPlan, wildernessConflictSpec, wildernessConflictTransfer, wildernessCraftMaterials, wildernessNightfall, wildernessResult, wildernessToll } from './engine'
import type { Command, SoloState } from './engine'
import { availableConflictApproaches, caveResidentFamily, conflictActorDifficulty, conflictCheck, conflictEquipmentName } from './icemark-wilderness-conflicts'
import type { ConflictApproach, ConflictAttribute } from './icemark-wilderness-conflicts'
import { LuckReroll } from './LuckReroll'
import type { RerollLuck } from './LuckReroll'
import { canFight } from './opposition'
import { warbandName } from './icemark-warband'
import { untilNextDawn } from './journey'
import type { HeroLink } from './PlayArea'

const approachLabels = {
  continue: ['Continuar', 'Continue'],
  hide: ['Esconder a companhia', 'Hide the company'],
  run: ['Correr', 'Run'],
  intervene: ['Intervir', 'Intervene'],
  ignore: ['Seguir viagem', 'Continue traveling'],
  pay: ['Pagar', 'Pay'],
  refuse: ['Recusar', 'Refuse'],
  negotiate: ['Negociar', 'Negotiate'],
  enter: ['Entrar na caverna', 'Enter the cavern'],
  wait: ['Esperar junto à fogueira', 'Wait by the fire'],
  dig: ['Continuar cavando', 'Keep digging'],
  turnBack: ['Voltar pelo caminho de chegada', 'Turn back the way you came'],
  duel: ['Aceitar duelo', 'Accept the duel'],
  desecrate: ['Derrubar os totens', 'Tear down the totems'],
} as const
const checkLabels: Record<ConflictAttribute, readonly [string, string]> = {
  detect: ['Rolar Detecção', 'Roll Detect'],
  sneak: ['Rolar Furtividade', 'Roll Sneak'],
  influence: ['Rolar Influência', 'Roll Influence'],
  survival: ['Rolar Sobrevivência', 'Roll Survival'],
  reflex: ['Rolar Reflexos', 'Roll Reflex'],
}

export function WildernessConflict({ state, heroes, send, reroll }: {
  state: SoloState; heroes: HeroLink[]; send: (command: Command) => Promise<boolean>; reroll: RerollLuck
}) {
  const t = useT()
  const english = useLanguage() === 'en'
  const spec = wildernessConflictSpec(state)!
  const options = availableConflictApproaches(spec)
  const draw = state.pending?.wildernessConflict
  const pending = state.pending!
  const [approach, setApproach] = useState<ConflictApproach>(options[0]!)
  const [leader, setLeader] = useState('')
  const [helps, setHelps] = useState<string[]>([])
  const [busy, setBusy] = useState(false)
  const [recipient, setRecipient] = useState('')
  const check = draw ? wildernessConflictPlan(state) : conflictCheck(spec, approach)
  const eligible = check ? heroes.flatMap(hero => {
    const difficulty = conflictActorDifficulty(hero, check.attribute)
    return state.party.includes(hero.id) && canFight(hero) && difficulty != null ? [{ ...hero, difficulty }] : []
  }) : []
  const actor = eligible.find(hero => hero.id === leader) ?? eligible[0]
  const helpers = check?.assistance ? eligible.filter(hero => hero.id !== actor?.id && hero.sneakTrained) : []
  const assistants = helpers.filter(helper => helps.includes(helper.id)).map(helper => helper.id)
  const next = draw?.actors[draw.checks.length]
  const outcome = wildernessConflictOutcome(state)
  const dice = wildernessConflictDice(state)
  const toll = wildernessToll(state)
  const bridge = spec.toll === 'bridge'
  const eventNumber = wildernessResult(state)?.number
  const caveCamp = eventNumber === 80
  const boneCaravan = spec.family === 'skeletonWarriors'
  const requiresActor = approach === 'negotiate' || boneCaravan && approach === 'enter'
  const banditChallenge = eventNumber === 54
  const pilgrims = eventNumber === 57
  const captain = banditChallenge ? heroes.find(hero => hero.id === state.party[0]) : undefined
  const redDragons = spec.family === 'redDragons'
  const waitingForDawn = redDragons && outcome === 'pass'
  const wayBack = bridge && retreatDestinations(state, 'event')[0]
  const transfer = wildernessConflictTransfer(state)
  const cost = Math.max(0, -(transfer?.amount ?? 0))
  const payment = cost > 0
  const recipients = heroes.filter(hero => state.party.includes(hero.id) && canFight(hero)
    && (!payment || (hero.currency ?? 0) >= cost * coin.silver))
  const selectedRecipient = recipients.find(hero => hero.id === recipient) ?? recipients[0]
  const units = transfer?.kind === 'rations' ? t('rações', 'rations')
    : transfer?.kind === 'fowl' ? t('porções de carne de ave', 'portions of fowl meat') : t('pratas', 'silver')
  const materials = wildernessCraftMaterials(transfer)
  const victory = pending.resolution?.ending === 'victory'
  const approachLabel = (option: ConflictApproach) => {
    if (boneCaravan && option === 'enter') return t('Investigar os destroços', 'Investigate the wreckage')
    if (eventNumber === 112 && option === 'ignore') return t('Recuar com cautela', 'Withdraw cautiously')
    if (banditChallenge && option === 'refuse') return options.includes('duel') ? t('Recusar duelo', 'Refuse the duel') : t('Enfrentar o bando', 'Fight the gang')
    if (pilgrims && option === 'refuse') return t('Enfrentar os peregrinos', 'Fight the pilgrims')
    if (bridge && option === 'refuse') return t('Enfrentar os guardas', 'Fight the guards')
    if (redDragons && option === 'intervene') return t('Atacar os dragões', 'Attack the dragons')
    if (redDragons && option === 'wait') return t('Ficar imóvel no esconderijo', 'Stay still in hiding')
    return t(approachLabels[option][0], approachLabels[option][1])
  }
  const name = (id: string) => heroes.find(hero => hero.id === id)?.name ?? id
  const act = async (command: Command) => {
    if (busy) return false
    setBusy(true)
    try { return await send(command) } finally { setBusy(false) }
  }
  const begin = (selected: ConflictApproach) => {
    const participants = check?.everyone ? eligible : actor ? [actor] : []
    return act({ type: 'beginWildernessConflict', approach: selected, actors: participants.map(({ id, difficulty }) =>
      ({ id, difficulty: assistedDifficulty(difficulty + (check?.difficultyIncrease ?? 0), assistants.length) })), assistants })
  }
  const expression = dice && ((dice.count > 1 ? dice.count : '') + 'd' + dice.sides)
  const roll = async (faces: number[]) => { await act(faces.length === 1 ? { type: 'roll', face: faces[0]! } : { type: 'rollPool', faces }) }
  return <>
    {!victory && <p>{t(...spec.description)}</p>}
    {redDragons && !draw && <p>{t('Dragões avistados', 'Dragons spotted')} · {pending.companySize ?? state.party.length}</p>}
    {!draw && <>
      {banditChallenge && options.includes('duel') && <p>{t('Quem lidera a companhia', 'Company captain')} · <strong>{captain?.name ?? '—'}</strong>
        {!canFight(captain) && ' · ' + t('Precisa estar apto para aceitar o duelo.', 'Must be able to fight to accept the duel.')}</p>}
      {!banditChallenge && options.length > 1 && options[0] !== 'intervene' && <fieldset className="solo-inline">
        <legend>{t('Como a companhia reage?', 'How does the company react?')}</legend>
        {options.map(option => <label key={option}>
          <input type="radio" name="wilderness-approach" checked={option === approach} disabled={option === 'turnBack' && !wayBack} onChange={() => {
            setApproach(option)
            setLeader('')
            setHelps([])
          }} /> {approachLabel(option)}{option === 'pay' && ' · ' + toll + ' ' + units}
        </label>)}
      </fieldset>}
      {check && !check.everyone && eligible.length > 1 && <label className="field">{t('Quem faz o teste?', 'Who makes the check?')}
        <select value={actor?.id ?? ''} onChange={event => {
          setLeader(event.currentTarget.value)
          setHelps([])
        }}>{eligible.map(hero => <option key={hero.id} value={hero.id}>{hero.name}</option>)}</select>
      </label>}
      {helpers.length > 0 && <fieldset className="solo-inline">
        <legend>{t('Cada ajudante treinado em Furtividade reduz a dificuldade em 3.', 'Each helper trained in Sneak lowers the difficulty by 3.')}</legend>
        {helpers.map(hero => <label key={hero.id}>
          <input type="checkbox" checked={helps.includes(hero.id)} onChange={event => {
            const checked = event.currentTarget.checked
            setHelps(ids => checked ? [...ids, hero.id] : ids.filter(id => id !== hero.id))
          }} /> {hero.name}
        </label>)}
      </fieldset>}
      {check?.difficultyIncrease && <p className="quiet">{t('A hostilidade aumenta a dificuldade de Influência em 3.',
        'Hostility raises the Influence difficulty by 3.')}</p>}
      {check && !eligible.length && <p className="quiet">{approach === 'negotiate'
        ? t('Vincule uma ficha apta para negociar.', 'Link an eligible character to negotiate.')
        : boneCaravan ? t('Vincule uma ficha apta para investigar.', 'Link an eligible character to investigate.')
          : t('Ninguém pode fazer o teste. A companhia será alcançada.', 'Nobody can make the check. The company will be caught.')}</p>}
      <div className="solo-actions">
        {banditChallenge || options[0] === 'intervene' ? options.map((option, index) => <button key={option} type="button" disabled={busy || option === 'duel' && !canFight(captain)}
          className={index === 0 ? 'button solo-primary' : 'button'} onClick={() => void begin(option)}>
          {approachLabel(option)}
        </button>) : <button type="button" className="button solo-primary" disabled={busy || approach === 'desecrate' && !heroes.some(canFight) || requiresActor && !eligible.length || pilgrims && approach === 'refuse' && !state.party.length} onClick={() => void begin(approach)}>
          {check && eligible.length ? t('Preparar teste', 'Prepare check') : approach === 'continue' && spec.nightfall && !wildernessNightfall(state)
            ? t('Deixar a região', 'Leave the area') : approach === 'continue' ? t('Preparar encontro', 'Prepare encounter') : approachLabel(approach)}
        </button>}
      </div>
    </>}
    {draw && <>
      {draw.checks.length > 0 && <ul className="solo-records" aria-label={t('Testes do encontro', 'Encounter checks')}>
        {draw.checks.map(result => <li key={result.actor}>
          <strong>{name(result.actor!)}</strong> · {result.automatic
            ? t('Êxito automático · Abraço da floresta', 'Automatic success · Forest’s Embrace')
            : checkTotal(result) + ' / ' + result.difficulty + ' · ' + (checkPassed(result) ? t('Êxito', 'Success') : t('Fracasso', 'Failure'))}
        </li>)}
      </ul>}
      {next && check && <CheckDice key={next.id} kind={check.attribute === 'reflex' ? 'wildernessReflex' : 'wildernessSkill'}
        survival={check.attribute === 'survival'}
        actors={[{ ...next, name: name(next.id) }]} label={t(...checkLabels[check.attribute])} roll={pending.check}
        physical={!bridge && !pilgrims && !boneCaravan && spec.family !== 'treants'} onRoll={result => act({ type: 'checkRoll', roll: result })} />}
      {pending.check && <LuckReroll state={state} heroes={heroes} reroll={reroll} />}
      {pending.check && !pending.luckReroll && <button className="button solo-primary" type="button" disabled={busy}
        onClick={() => void act({ type: 'recordWildernessCheck' })}>{t('Registrar teste', 'Record check')}</button>}
      {draw.risk !== undefined && <p className="quiet">{caveCamp ? t(...warbandName(caveResidentFamily(draw.risk))) : spec.family === 'wolves' ? t('Lobos na clareira', 'Wolves in the clearing')
        : pilgrims ? t('Reação dos peregrinos', 'Pilgrims’ reaction') : spec.toll === 'rider' ? t('Risco de emboscada', 'Ambush risk') : t('Retorno dos caçadores', 'Hunters returning')} · d6 → {draw.risk}</p>}
      {draw.search !== undefined && <p className="quiet">{t('Busca', 'Search')} · d6 → {draw.search}</p>}
      {draw.search !== undefined && draw.search <= 2 && <p>{t('A companhia não encontrou nada de valor.',
        'The company found nothing of value.')}</p>}
      {transfer?.amount !== undefined && <div className="solo-consequence">
        <p><strong>{payment ? t('Pedágio', 'Toll') : t('Recompensa', 'Reward')} · {transfer.kind === 'equipment'
          ? t(...conflictEquipmentName(transfer.item)) : materials ? materials.map(item => item.quantity + ' × ' + t(...item.name)).join(' · ')
            : Math.abs(transfer.amount) + ' ' + units}</strong></p>
        {transfer.kind === 'equipment' && transfer.item === skraethPoisonDagger.id && <p>
          {t('Os dois Skraeth’khar oferecem a adaga em agradecimento. Superar a dificuldade de um ataque em 4 ou mais deixa um alvo suscetível Enjoado por veneno.',
            'Both Skraeth’khar offer the dagger in thanks. Beating the attack difficulty by 4 or more leaves a susceptible target Sickened by poison.')}
        </p>}
        {transfer.kind === 'equipment' && transfer.item === skulkrinTotem.id && <p>
          {t('Na carga, reduz em 1 a dificuldade de Furtividade e de Acuidade para furtar, abrir fechaduras e desarmar armadilhas.',
            'While carried, lowers Sneak difficulty and Finesse difficulty for theft, lockpicking, and disarming traps by 1.')}
        </p>}
        {transfer.kind === 'equipment' && transfer.item === vengefulHelmet.id && <p>
          {t('Concede +1 de Armadura enquanto estiver vestido. Equipe o elmo na ficha de quem o recolher.',
            'Grants +1 Armor while worn. Equip it from the sheet of the character who collects it.')}
        </p>}
        {selectedRecipient && <label className="field">{payment ? t('Quem paga?', 'Who pays?') : t('Quem recolhe?', 'Who collects?')}
          <select value={selectedRecipient.id} onChange={event => setRecipient(event.currentTarget.value)}>
            {recipients.map(hero => <option key={hero.id} value={hero.id}>{hero.name}</option>)}
          </select>
        </label>}
        {payment && !selectedRecipient && <p>{t('Nenhum integrante tem saldo suficiente.', 'No company member has enough silver.')}</p>}
        <div className="solo-actions">
          <button type="button" className="button solo-primary" disabled={busy || !selectedRecipient}
            onClick={() => void act({ type: 'settleWildernessConflict', hero: selectedRecipient?.id })}>
            {payment ? t('Confirmar pagamento', 'Confirm payment') : t('Recolher recompensa', 'Collect reward')}
          </button>
          <button type="button" className="button" disabled={busy} onClick={() => void act(payment
            ? { type: 'refuseWildernessToll' } : { type: 'settleWildernessConflict' })}>
            {payment ? bridge ? t('Recusar e enfrentar os guardas', 'Refuse and fight the guards') : t('Recusar pagamento', 'Refuse payment')
              : t('Deixar recompensa', 'Leave reward')}
          </button>
        </div>
        {payment && wayBack && <button type="button" className="text-button solo-cancel" disabled={busy}
          onClick={() => void act({ type: 'refuseWildernessToll', retreat: true })}>
          {t('Recusar e voltar', 'Refuse and turn back')}
        </button>}
      </div>}
      {!dice && !transfer && (victory || outcome && outcome !== 'fight') && <div className="solo-actions">
        {!victory && <p>{outcome === 'retreat' && wayBack
          ? t('A companhia volta para', 'The company returns to') + ' ' + t(...wayBack.name) + '. '
            + t('A ponte fica bloqueada.', 'The bridge stays blocked.')
          : waitingForDawn ? t('A companhia retomará a viagem ao amanhecer.', 'The company will resume traveling at dawn.') + ' '
            + calendar(state.minute + untilNextDawn(state.minute), english)
            : boneCaravan && draw.approach === 'enter' && outcome === 'pass'
              ? t('A busca nos destroços não rendeu provisões.', 'The search of the wreckage yielded no supplies.')
              : t('A companhia pode seguir viagem.', 'The company can continue traveling.')}</p>}
        <button className="button solo-primary" type="button" disabled={busy} onClick={() => void act({ type: 'confirm' })}>
          {waitingForDawn ? t('Esperar até o amanhecer', 'Wait until dawn') : t('Concluir encontro', 'Finish encounter')}
        </button>
      </div>}
      {dice && <div className="solo-actions">
        {!!pending.warband?.followers.length && <p>{t('Resultados do bando', 'Warband rolls')} · {pending.warband.followers.join(', ')}</p>}
        <button className="button solo-primary" type="button" disabled={busy} onClick={() => void roll(
          rollQuickDice([{ sides: dice.sides, count: dice.count }]).groups[0]!.dice.map(chain => chain[0]!)
        )}><Dices size={16} aria-hidden="true" />
          {dice.step === 'name' ? t('Identificar inimigo nomeado', 'Identify the named enemy')
          : dice.step === 'risk' ? caveCamp ? t('Rolar moradores da caverna', 'Roll cave residents') : spec.family === 'wolves' ? t('Verificar a presença de lobos', 'Check for wolves')
            : pilgrims ? t('Rolar reação dos peregrinos', 'Roll the pilgrims’ reaction')
            : spec.toll === 'rider' ? t('Verificar emboscada', 'Check for an ambush') : t('Verificar retorno dos caçadores', 'Check if the hunters return')
          : dice.step === 'search' ? spec.victorySearch === 'skulkrin' ? t('Vasculhar os pertences', 'Search the belongings')
            : t('Vasculhar o campo', 'Search the battlefield')
          : dice.step === 'reward' ? transfer?.kind === 'crowSpoils' ? t('Rolar espólios dos corvos', 'Roll crow spoils')
            : transfer?.kind === 'treantSpoils' ? t('Rolar espólios dos Entes', 'Roll Treant spoils')
            : transfer?.kind === 'wolfSpoils' ? t('Rolar espólios dos lobos', 'Roll wolf spoils')
            : boneCaravan ? t('Rolar rações encontradas', 'Roll rations found') : t('Rolar recompensa', 'Roll reward') : t('Compor o bando', 'Compose the warband')} · {expression}
        </button>
        {eventNumber !== 112 && !boneCaravan && !bridge && !pilgrims && !caveCamp && !pending.merchantRaidKey && !pending.wolfMenaceKey && spec.family !== 'hungerCrows' && spec.family !== 'treants' && !spec.victorySearch && <PhysicalDungeonDice count={dice.count} sides={dice.sides} busy={busy} expression={expression!} record={roll} />}
      </div>}
    </>}
  </>
}
