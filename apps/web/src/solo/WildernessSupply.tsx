import { useState } from 'react'
import { Dices } from 'lucide-react'
import { coin } from '@vagabond/domain/choices'
import { rollQuickDice } from '@vagabond/domain/quick-roll'
import { useT } from '../sheet/language'
import type { Text } from './catalog'
import { CheckDice } from './CheckDice'
import { herbName } from './foraging'
import { isFeyAncestry } from './icemark-wilderness'
import { canHelpFrozenCaravan, hasWildernessLoot, tastedSupplyFace, woodenPersuasionAmulet } from './icemark-wilderness-supplies'
import { assistedDifficulty, checkPassed, checkTotal } from './checks'
import { dueWeather, wildernessHerbReroll, wildernessSupplyDice, wildernessSupplyReview, wildernessSupplySpec } from './engine'
import type { Command, SoloState } from './engine'
import { LuckReroll } from './LuckReroll'
import { canFight } from './opposition'
import type { RerollLuck } from './LuckReroll'
import type { HeroLink } from './PlayArea'

const checkLabels: Record<'will' | 'survival' | 'detect' | 'mightTest' | 'influence', Text> = {
  will: ['Rolar Vontade', 'Roll Will'],
  survival: ['Rolar Sobrevivência', 'Roll Survival'],
  detect: ['Rolar Detecção', 'Roll Detect'],
  mightTest: ['Rolar Força', 'Roll Might'],
  influence: ['Rolar Influência', 'Roll Influence'],
}

export function WildernessSupply({ state, heroes, send, reroll }: {
  state: SoloState; heroes: HeroLink[]; send: (command: Command) => Promise<boolean>; reroll: RerollLuck
}) {
  const t = useT()
  const spec = wildernessSupplySpec(state)!
  const draw = state.pending?.wildernessSupply
  const [picked, setPicked] = useState('')
  const [volunteers, setVolunteers] = useState<string[]>([])
  const [helps, setHelps] = useState<string[]>([])
  const [recipient, setRecipient] = useState('')
  const [busy, setBusy] = useState(false)
  const members = heroes.filter(hero => state.party.includes(hero.id) && (hero.hp ?? 0) > 0)
  const feyGuides = spec.feyForest ? members.filter(hero => isFeyAncestry(hero.ancestry)).map(hero => hero.id) : []
  const protectedByForest = !!(draw?.feyGuides ?? feyGuides).length
  const wounded = spec.singleWound ? members.filter(hero => hero.hp !== null && hero.maxHp !== null && hero.hp < hero.maxHp) : []
  const patient = wounded.find(hero => hero.id === picked) ?? wounded[0]
  const water = spec.taste === 'water'
  const eligible = spec.stoneTouch ? members.filter(canFight) : members
  const chooseVolunteers = (water || spec.stoneTouch) && eligible.length > 1
  const affected = spec.singleWound ? patient ? [patient] : []
    : chooseVolunteers ? eligible.filter(hero => volunteers.includes(hero.id)) : eligible
  const check = spec.check
  const poisoned = tastedSupplyFace(spec, draw) === 6
  const exposed = spec.winterClothes ? affected.filter(hero => !hero.winterClothes) : affected
  const actors = check ? exposed.flatMap(hero => {
    if ((spec.caravan || spec.onFailure === 'hazard') && !canFight(hero)) return []
    const difficulty = check.attribute === 'will' ? hero.saves?.will : hero[check.attribute]
    return difficulty == null ? [] : [{ id: hero.id, name: hero.name, difficulty }]
  }) : []
  const actor = actors.find(hero => hero.id === picked) ?? actors[0]
  const participants = check?.everyone ? actors : actor ? [actor] : []
  const helpers = spec.caravan ? members.filter(hero => hero.id !== actor?.id && canFight(hero) && canHelpFrozenCaravan(hero)) : []
  const assistants = helpers.filter(hero => helps.includes(hero.id)).map(hero => hero.id)
  const validCheck = !check || (check.everyone ? actors.length === exposed.length : !!actor)
  const current = !spec.taste || poisoned ? draw?.actors[draw.checks.length] : undefined
  const testedMember = members.find(hero => hero.id === current?.id)
  const name = (id?: string) => heroes.find(hero => hero.id === id)?.name ?? id ?? ''
  const dice = wildernessSupplyDice(state)
  const herbReroll = wildernessHerbReroll(state)
  const review = wildernessSupplyReview(state)
  const ready = !!review && !state.pending?.luckReroll
  const carriers = members.filter(hero => (hero.currency ?? 0) >= (spec.price ?? 0) * coin.silver
    && (!draw || draw.members.includes(hero.id)))
  const carrier = carriers.find(hero => hero.id === recipient) ?? carriers[0]
  const prize = review?.loot
  const hasLoot = prize && hasWildernessLoot(prize)
  const needsCarrier = hasLoot || !!review?.price
  const pendingCheck = state.pending?.check
  const updatingWeather = !!state.pending?.supplyRetries && !draw && !!dueWeather(state)
  const reply = async (command: Command) => {
    setBusy(true)
    try { return await send(command) } finally { setBusy(false) }
  }
  const apply = (leaveLoot = false) => draw?.review ? reply({ type: 'supplyApply', key: draw.review.key })
    : reply({ type: 'supplyReview', review: { key: 't16-' + crypto.randomUUID(),
      hero: needsCarrier && !leaveLoot ? carrier?.id : undefined, leaveLoot: leaveLoot ? true : undefined } })

  if (draw?.stoneRecovery && draw.review) return <>
    <div className="solo-skill-context" role="status">
      <p>{t('Por um instante, quem resistiu às pedras fica inconsciente.', 'Those who resisted the stones briefly fall unconscious.')}</p>
      <p>{draw.checks.filter(checkPassed).map(roll => name(roll.actor)).join(', ')}</p>
    </div>
    <button type="button" className="button solo-primary" disabled={busy}
      onClick={() => void reply({ type: 'recoverStoneTouch', key: draw.review!.key })}>
      {t('Esperar que despertem', 'Wait for them to wake')}
    </button>
  </>

  return <>
    <p>{spec.feyForest === 'embrace' && !protectedByForest
      ? t('A floresta permanece silenciosa enquanto a companhia passa.', 'The forest stays silent as the company passes.')
      : t(...spec.description)}</p>
    {spec.winterClothes && members.some(hero => hero.winterClothes) && <p className="quiet">
      {t('Com roupas de inverno', 'Wearing winter clothes')} · {members.filter(hero => hero.winterClothes).map(hero => hero.name).join(', ')}
    </p>}
    {!draw && <>
      {!!state.pending?.supplyRetries && <p role="status">{t('As carroças continuam presas. A companhia pode tentar de novo ou seguir viagem.',
        'The carts are still stuck. The company can try again or continue traveling.')}</p>}
      {updatingWeather && <p role="status">{t('Atualizando a duração do clima.', 'Updating weather duration.')}</p>}
      {chooseVolunteers && <fieldset className="solo-inline">
        <legend>{spec.stoneTouch ? t('Quem toca as pedras?', 'Who touches the stones?') : t('Quem bebe da água?', 'Who drinks the water?')}</legend>
        {eligible.map(hero => <label key={hero.id}>
          <input type="checkbox" checked={volunteers.includes(hero.id)} onChange={event => {
            const checked = event.currentTarget.checked
            setVolunteers(ids => checked ? [...ids, hero.id] : ids.filter(id => id !== hero.id))
          }} />{hero.name}
        </label>)}
      </fieldset>}
      {wounded.length > 1 && <label className="field">{t('Quem recebe o tratamento?', 'Who receives treatment?')}
        <select value={patient?.id ?? ''} onChange={event => setPicked(event.currentTarget.value)}>
          {wounded.map(hero => <option value={hero.id} key={hero.id}>{hero.name} · {hero.hp}/{hero.maxHp} {t('PV', 'HP')}</option>)}
        </select>
      </label>}
      {spec.singleWound && !patient && <p className="quiet">{t('Ninguém na companhia precisa de tratamento.', 'Nobody in the company needs treatment.')}</p>}
      {check && !check.everyone && actors.length > 1 && <label className="field">{t('Quem faz o teste?', 'Who makes the check?')}
        <select value={actor?.id ?? ''} onChange={event => { setPicked(event.currentTarget.value); setHelps([]) }}>
          {actors.map(hero => <option value={hero.id} key={hero.id}>{hero.name}</option>)}
        </select>
      </label>}
      {helpers.length > 0 && <fieldset className="solo-inline">
        <legend>{t('Cada ajudante com Força 5 ou mais reduz a dificuldade em 3.', 'Each helper with Might 5 or higher lowers the difficulty by 3.')}</legend>
        {helpers.map(hero => <label key={hero.id}>
          <input type="checkbox" checked={helps.includes(hero.id)} onChange={event => {
            const selected = event.currentTarget.checked
            setHelps(ids => selected ? [...ids, hero.id] : ids.filter(id => id !== hero.id))
          }} />{hero.name}
        </label>)}
      </fieldset>}
      {!validCheck && <p className="quiet">{t('Confira as fichas da companhia antes de rolar o teste.', 'Check the company’s sheets before rolling.')}</p>}
      {!!spec.price && !carrier && <p className="quiet">{t('Nenhuma ficha da companhia tem saldo suficiente.', 'No company member has enough silver.')}</p>}
      <div className="solo-actions">
        {(!spec.singleWound || patient) && <button type="button" className="button solo-primary" disabled={busy || updatingWeather || !affected.length || !validCheck || !!spec.price && !carrier}
          onClick={() => void reply({ type: 'beginSupply', members: affected.map(hero => hero.id),
            actors: participants.map(({ id, difficulty }) => ({ id, difficulty: assistedDifficulty(difficulty, assistants.length) })),
            assistants: assistants.length ? assistants : undefined, feyGuides: feyGuides.length ? feyGuides : undefined })}>
          {state.pending?.supplyRetries ? t('Tentar de novo', 'Try again') : spec.choice ? t(...spec.choice) : spec.winterClothes ? t('Enfrentar o vento', 'Face the wind')
            : spec.feyForest === 'thicket' ? t('Atravessar a mata fechada', 'Cross the thicket')
              : spec.feyForest === 'embrace' ? t('Prosseguir pela floresta', 'Continue through the forest')
                : check ? t('Preparar teste', 'Prepare check') : t('Continuar', 'Continue')}
        </button>}
        {!!spec.declineFatigue && <button type="button" className="button" disabled={busy || !affected.length}
          onClick={() => void reply({ type: 'beginSupply', members: affected.map(hero => hero.id), actors: [], decline: true })}>
          {t('Recusar a canção', 'Decline the song')}
        </button>}
        {spec.choice && !spec.declineFatigue && (!spec.singleWound || !patient) && <button type="button" className="button" disabled={busy || updatingWeather}
          onClick={() => void reply({ type: 'wildernessChoice' })}>{t('Seguir viagem', 'Continue traveling')}</button>}
      </div>
    </>}
    {draw && <>
      {draw.berries !== undefined && <p role="status">{t('Bagas', 'Berries')} · d6 → {draw.berries} · {poisoned
        ? t('Venenosas. Cada integrante testa Vontade.', 'Poisonous. Each company member makes a Will Save.')
        : t('Seguras. A companhia pode recolher mais para a viagem.', 'Safe. The company can gather more for the journey.')}</p>}
      {water && <p className="quiet">{t('Beberam', 'Drank the water')} · {draw.members.map(name).join(', ')}</p>}
      {draw.water !== undefined && <p role="status">{t('Água', 'Water')} · d6 → {draw.water} · {poisoned
        ? t('Envenenada. Quem bebeu testa Vontade.', 'Poisoned. Each drinker makes a Will Save.')
        : t('Restauradora. Role d6 de cura para cada pessoa que bebeu.', 'Restorative. Roll d6 healing for each drinker.')}</p>}
      {!!draw.assistants?.length && <p className="quiet">{t('Ajudantes', 'Helpers')} · {draw.assistants.map(name).join(', ')}</p>}
      {draw.checks.length > 0 && <ul className="solo-records" aria-label={t('Testes do encontro', 'Encounter checks')}>
        {draw.checks.map(roll => <li key={roll.actor}><strong>{name(roll.actor)}</strong> · {roll.automatic
          ? t('Êxito automático · Abraço da floresta', 'Automatic success · Forest’s Embrace') : checkTotal(roll) + ' / ' + roll.difficulty}
          {' · '}{checkPassed(roll) ? t('Êxito', 'Success') : t('Fracasso', 'Failure')}</li>)}
      </ul>}
      {current && check && <CheckDice key={current.id} kind={check.attribute === 'will' ? 'wildernessWill' : 'wildernessSkill'}
        survival={check.attribute === 'survival'}
        actors={[{ ...current, name: name(current.id) }]} label={t(...checkLabels[check.attribute])}
        roll={pendingCheck} favorSource={poisoned && testedMember?.poisonSaveFavor ? ['Resistência a Venenos', 'Mithridatism'] : undefined}
        onRoll={roll => reply({ type: 'checkRoll', roll })} />}
      {pendingCheck && <LuckReroll state={state} heroes={heroes} reroll={reroll} />}
      {pendingCheck && !state.pending?.luckReroll && <button type="button" className="button" disabled={busy}
        onClick={() => void reply({ type: 'supplyCheckRecord' })}>{t('Registrar teste', 'Record check')}</button>}
      {herbReroll && <p className="quiet">{t('A Pétala Lunar só pode ser obtida à tarde ou à noite. A quantidade já está salva.',
        'Moonpetal is available in the afternoon or at night. The quantity is already saved.')}</p>}
      {spec.stoneTouch && dice.length > 0 && <p className="quiet">
        {dice.map(die => ('actor' in die ? name(die.actor) + ' · ' : '') + 'd' + die.sides).join(' / ')}
      </p>}
      {draw.searchRoll !== undefined && <p className="quiet">{t('Busca', 'Search')} · d6 → {draw.searchRoll}</p>}
      {!!draw.equipmentMisses && !draw.faces && <p role="status">{t('O resultado 29 está em branco na T11. Role de novo.', 'Result 29 is blank in T11. Roll again.')}</p>}
      {dice.length > 0 && <button type="button" className="button solo-primary" disabled={busy} onClick={() => {
        const faces = dice.map(({ sides }) => sides === 3 ? Math.floor(Math.random() * 3) + 1
          : rollQuickDice([{ sides, count: 1 }]).groups[0]!.dice[0]![0]!)
        void reply(faces.length === 1 ? { type: 'roll', face: faces[0]! } : { type: 'rollPool', faces })
      }}><Dices size={16} aria-hidden="true" />{herbReroll ? t('Rerrolar tipo de erva · d100', 'Reroll herb type · d100')
          : dice[0]?.kind === 'equipment' ? t('Sortear equipamento · T11 · d100', 'Draw equipment · T11 · d100')
          : dice[0]?.kind === 'rune' ? t('Sortear runa · T27 · d100', 'Draw rune · T27 · d100')
          : dice[0]?.kind === 'sharedHeal' ? t('Rolar cura da canção · d10', 'Roll song healing · d10')
          : dice.length === 1 && dice[0]?.kind === 'relieve' ? t('Rolar alívio da Fadiga', 'Roll Fatigue relief') + ' · d' + dice[0].sides
          : dice[0]?.kind === 'search' ? t('Rolar busca · d6', 'Roll search · d6')
            : dice[0]?.kind === 'berries' ? t('Rolar pelas bagas · d6', 'Roll for the berries · d6')
              : dice[0]?.kind === 'water' ? t('Rolar pela água · d6', 'Roll for the water · d6')
                : water ? t('Rolar cura', 'Roll healing') + ' · ' + (dice.length === 1 ? 'd6' : dice.length + 'd6')
                  : t('Rolar consequência', 'Roll consequence')}</button>}
      {ready && <div className="solo-skill-context">
        {spec.feyForest === 'thicket' && protectedByForest && <p>{t('Os integrantes feéricos guiam a companhia pela mata.',
          'The Fey members guide the company through the thicket.')}</p>}
        {spec.feyForest === 'embrace' && protectedByForest && <p>{t('Integrantes feéricos têm êxito automático em Sobrevivência enquanto permanecerem nesta floresta hoje.',
          'Fey members automatically pass Survival Checks while in this forest today.')}</p>}
        {spec.search && !hasLoot && <p>{t('A companhia não encontrou nada de valor.', 'The company found nothing of value.')}</p>}
        {!spec.stoneTouch && draw.faces?.length ? <p>{t('Rolagem', 'Roll')} · {draw.faces.join(' + ')}</p> : null}
        {!!prize?.rations && <p>{prize.rations} {t('rações encontradas', 'rations found')}</p>}
        {!!prize?.bandages && <p>{prize.bandages} {t('bandagens encontradas', 'bandages found')}</p>}
        {!!prize?.torches && <p>{prize.torches === 1 ? t('1 tocha encontrada', '1 torch found')
          : prize.torches + ' ' + t('tochas encontradas', 'torches found')}</p>}
        {prize?.persuasionAmulet && <p>{t(...woodenPersuasionAmulet)} · {t('Influência social com dificuldade −1 enquanto estiver na carga',
          'Social Influence difficulty −1 while carried')}</p>}
        {prize?.rune && <p><strong>{t(prize.rune.title[0], prize.rune.title[1])}</strong> · {t(...prize.rune.use)}</p>}
        {prize?.equipment && <p>{prize.equipment.quantity && prize.equipment.quantity > 1 ? prize.equipment.quantity + ' × ' : ''}{t(...prize.equipment.name)}
          {spec.search?.reward && <> · {t(...prize.equipment.description)}</>}</p>}
        {prize?.herbs && <p>{prize.herbs.quantity} × {t(...herbName(prize.herbs.herb))}</p>}
        {!!prize?.silver && <p>{prize.silver} {t('pratas encontradas', 'silver found')}</p>}
        {!!prize?.iron && <p>{prize.iron} {t('unidades de ferro encontradas', 'units of iron found')}</p>}
        {!!prize?.spoiled && <p>{t('Até 3 rações na carga da companhia são perdidas.', 'Up to 3 carried rations are lost.')}</p>}
        {spec.caravan && <p>{t('Tempo da tentativa · 1 Jornada', 'Time for this attempt · 1 Shift')}</p>}
        {Object.values(review.effects).some(effect => effect.fatigue || effect.hp || effect.sickened || effect.stoneSleep) && <ul className="solo-records">
          {Object.entries(review.effects).map(([id, effect]) => <li key={id}><strong>{name(id)}</strong>
            {effect.sickened && <span> · {members.find(hero => hero.id === id)?.immuneToSickness
              ? t('Imune a Enjoado', 'Immune to Sickened') : t('Enjoado', 'Sickened')}</span>}
            {effect.hp > 0 && <span> · {t('Recupera até ', 'Recovers up to ')}{effect.hp} {t('PV', 'HP')}</span>}
            {effect.hp < 0 && <span> · {t('Perde ', 'Loses ')}{-effect.hp} {t('PV', 'HP')}</span>}
            {effect.stoneSleep && <span> · {t('Inconsciente por um instante', 'Briefly unconscious')}</span>}
            {effect.fatigue === 'all' ? <span> · {t('Remove toda a Fadiga', 'Clears all Fatigue')}</span>
              : !!effect.fatigue && <span> · {effect.fatigue > 0 ? '+' : ''}{effect.fatigue} {t('Fadiga', 'Fatigue')}</span>}
          </li>)}
        </ul>}
        {!draw.review && needsCarrier && <label className="field">{spec.price ? t('Quem paga?', 'Who pays?') : t('Quem recolhe?', 'Who collects?')}
          <select value={carrier?.id ?? ''} onChange={event => setRecipient(event.currentTarget.value)}>
            {carriers.map(hero => <option key={hero.id} value={hero.id}>{hero.name}</option>)}
          </select>
        </label>}
        <div className="solo-actions">
          <button type="button" className="button solo-primary" disabled={busy || !draw.review && needsCarrier && !carrier}
            onClick={() => void apply()}>{draw.review ? t('Concluir registro', 'Finish recording')
              : spec.afterCollection ? t('Registrar achado', 'Record the find') : t('Aplicar consequência', 'Apply consequence')}</button>
          {!draw.review && hasLoot && !spec.price && <button type="button" className="button" disabled={busy}
            onClick={() => void apply(true)}>{t('Deixar o achado no local', 'Leave the find behind')}</button>}
        </div>
      </div>}
    </>}
  </>
}
