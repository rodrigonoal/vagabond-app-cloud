import { LeagueLayHands, handsResult } from './LeagueLayHands'
import { handsOptions } from './lay-hands'
import { Toast } from '../sheet/Toast'
import { useState } from 'react'
import Button from '@mui/material/Button'
import Checkbox from '@mui/material/Checkbox'
import FormControlLabel from '@mui/material/FormControlLabel'
import { ExpeditionGoals, ExpeditionTreasure } from './ExpeditionGoals'
import { LeagueStranded } from './LeagueStranded'
import { strandedOutcome } from './stranded'
import { LeaguePetrification } from './LeaguePetrification'
import { JourneyMap } from './JourneyMap'
import { LeaguePartyRoster } from './LeaguePartyRoster'
import { Compass, Footprints, Coins, Tent, Leaf } from 'lucide-react'
import { formatTravelDistance } from '@vagabond/domain/distance'
import { currentResources, sheetConditionEffects } from '@vagabond/domain/sheet-tracking'
import { ChoiceField, ChoiceOption, Selection } from '../sheet/Selection'
import { PlayDialog } from '../sheet/PlayDialog'
import { useLanguage, useT } from '../sheet/language'
import { ruinsDistance } from './party-save'
import type { PartySave } from './party-save'
import { addStudiedDie, advanceTownTime, leagueDate, merchantShiftLuck } from './town-time'
import { TownRest } from './TownRest'
import { canForage, paceMultiplier, roadCheckData, roadResult, startRoadComplication, startRoadForaging } from './road-rules'
import type { RoadPace } from './road-state'
import { RoadResolution } from './RoadResolution'
import { DiceResults } from '../sheet/DiceResults'
import { dungeonWillReshape, enterExploration, readDungeonLayouts } from './exploration'
import { leagueCombatHero } from './combat-hero'

const packagedDungeons = import.meta.glob('./dungeon-layouts.json', { eager: true, import: 'default' })
const startingLayouts = readDungeonLayouts(packagedDungeons['./dungeon-layouts.json'])

export function LeagueRoad({ party, save, equip }: { party: PartySave; save: (party: PartySave) => boolean; equip: (id: number) => void }) {
  const t = useT()
  const english = useLanguage() === 'en'
  const [treatment, setTreatment] = useState<PartySave['lastHands']>()
  const [navigatorId, setNavigator] = useState<number>()
  const [pace, setPace] = useState<RoadPace>('normal')
  const [direction, setDirection] = useState<1 | -1>()
  const [error, setError] = useState(false)
  const [camp, setCamp] = useState(false)
  const [foraging, setForaging] = useState(false)
  const [selectedForagers, setSelectedForagers] = useState<number[]>([])
  const here = party.distanceFromTown
  const pending = party.road?.pending
  const weather = party.road?.weather
  const previousRoll = party.road?.last
  const faces = previousRoll?.faces
  const journey = previousRoll?.journey
  const returning = journey && journey.destination < journey.origin
  const atTown = here === 0
  const atRuins = here === ruinsDistance
  const inTown = atTown && !pending
  const expedition = party.expedition
  const collected = expedition?.collectedValue ?? expedition?.treasureValue ?? 0
  const bringHome = !atTown && (!!collected || !!expedition?.marks.length || !!returning)
  const reshaped = atRuins && dungeonWillReshape(party)
  const canEnter = atRuins && (party.exploration ? party.exploration.outside && (!party.exploration.collapse || reshaped) : !!startingLayouts)
  const heading = pending ? t('Na estrada', 'On the road') : atTown ? t('Rota até as ruínas', 'Road to the ruins')
    : atRuins ? t('Exterior das ruínas', 'Ruins exterior') : t('Na estrada', 'On the road')
  const travelers = party.heroes.filter(({ dungeonDeathDawn }) => dungeonDeathDawn === undefined).map((hero) => {
    const { sheet, difficulty, favor, hinder } = roadCheckData(hero, 'survival')
    const edge = Number(favor) - Number(hinder || !!weather?.fog)
    const tracking = hero.choices.tracking
    const speed = sheet.travel ?? 0
    const { active } = sheetConditionEffects(sheet, tracking)
    const obstacle = hero.stoneCurse ? t('Petrificado', 'Petrified')
      : !(currentResources(sheet, tracking).hp ?? 0) ? t('Sem PV', 'No HP')
      : active.has('unconscious') ? t('Inconsciente', 'Unconscious')
      : active.has('paralyzed') ? t('Paralisado', 'Paralyzed')
      : active.has('incapacitated') ? t('Incapacitado', 'Incapacitated')
      : speed <= 0 ? t('Sem Velocidade de Viagem', 'No Travel Speed') : undefined
    const able = !obstacle
    const healer = active.has('paralyzed') && !hero.stoneCurse && !active.has('unconscious')
      ? party.heroes.find(h => h.choices.heroClass === 'revelator' &&
        handsOptions(party, h.id)?.options.some(o => o.target === hero.id && !o.reason && o.removed.includes('paralyzed')))
      : undefined
    return { hero, able, obstacle, healer, speed, difficulty, edge, scout: able && sheet.countPerk('scout') > 0, name: hero.choices.name.trim() || t('Herói sem nome', 'Unnamed Hero') }
  })
  const navigators = travelers.filter(({ able }) => able)
  // A dungeon visit remounts this view. Only infer the previous navigator if
  // the saved travel receipt names exactly one eligible party member.
  const prior = !atTown && journey?.navigator ? navigators.filter(entry => entry.name === journey.navigator) : []
  const navigator = navigators.find(({ hero }) => hero.id === navigatorId)
    ?? (prior.length === 1 ? prior[0] : navigators[0])
  const allAble = travelers.every(({ able }) => able)
  // As at room exits, a surviving companion can bring a statue home. No solo travel or scouting.
  const canReturn = travelers.every(({ able, hero }) => able || hero.stoneCurse && !hero.fallen)
  const canTravel = direction === -1 ? canReturn : allAble
  const fatigued = travelers.filter(({ hero }) => (hero.travelShifts ?? 0) >= 2).map(({ name }) => name)
  const destination = navigator && direction ? Math.min(ruinsDistance, Math.max(0,
    here + direction * navigator.speed * paceMultiplier[pace] * (weather?.storm ? .5 : 1))) : here
  const distance = Math.abs(destination - here)
  const remaining = direction === 1 ? ruinsDistance - destination : destination
  const end = leagueDate(party.elapsedShifts + 1)
  const date = leagueDate(party.elapsedShifts)
  const foragers = travelers.filter(({ hero }) => canForage(hero, direction ? pace : undefined))
  const merchants = travelers.filter(({ hero, able }) => able && merchantShiftLuck(hero)).map(({ name }) => name)
  const scouts = travelers.filter(({ scout }) => scout).map(({ name }) => name)
  const selected = foragers.filter(({ hero }) => selectedForagers.includes(hero.id)).map(({ hero }) => hero.id)
  const seed = () => party.road?.random ?? crypto.getRandomValues(new Uint32Array(1))[0]

  const travel = () => {
    if (!canTravel || !navigator || !direction || distance <= 0 || pending) return
    const heroes = party.heroes.map((hero) => {
      if (hero.dungeonDeathDawn !== undefined) return hero
      const travelShifts = (hero.travelShifts ?? 0) + 1
      if (travelShifts <= 2) return { ...hero, travelShifts }
      const fatigue = Math.min(5, (hero.choices.tracking?.fatigue ?? 0) + 1)
      return { ...hero, travelShifts, ...(fatigue === 5 && { fallen: true as const }), choices: { ...hero.choices, tracking: { ...hero.choices.tracking, fatigue,
        ...(fatigue === 5 && { hp: 0 }) } } }
    })
    let next = advanceTownTime({ ...party, heroes }, 1, true)
    for (const { hero, scout } of travelers) {
      if (next && scout && !next.heroes.find(({ id }) => id === hero.id)?.fallen) next = addStudiedDie(next, hero.id)
    }
    if (next && save(startRoadComplication(party, next, navigator.hero.id, destination, seed(), pace, selected))) setDirection(undefined)
    else setError(true)
  }
  const forage = () => {
    const advanced = advanceTownTime(party, 1)
    const next = advanced && startRoadForaging(party, advanced, selected, seed())
    if (next && save(next)) setForaging(false)
    else setError(true)
  }
  const open = (next: 1 | -1) => { setError(false); setSelectedForagers([]); setDirection(next) }
  const foragerChoices = foragers.length > 0 && <fieldset className="league-foragers">
    <legend>{direction ? t('Coletar durante a viagem', 'Forage while traveling') : t('Quem vai coletar?', 'Who will forage?')}</legend>
    {foragers.map(({ hero, name, scout }) => <FormControlLabel key={hero.id}
      label={direction && pace !== 'slow' ? name + ' · ' + (scout ? t('Batedor', 'Scout') : t('Mestre da sobrevivência', 'Survivalist')) : name} control={<Checkbox size="small"
      checked={selected.includes(hero.id)} onChange={(_, checked) => setSelectedForagers((ids) => checked
        ? [...ids, hero.id] : ids.filter((id) => id !== hero.id))} />} />)}
  </fieldset>
  const tired = travelers.flatMap(({ hero, name }) => {
    const fatigue = hero.choices.tracking?.fatigue
    return fatigue && !hero.fallen ? [name + ' ' + fatigue] : []
  })
  const lastJourney = journey && [returning ? t('Volta', 'Return') : t('Ida', 'Outbound'), journey.navigator,
    { normal: t('Normal', 'Normal'), fast: t('Rápido', 'Fast'), slow: t('Lento', 'Slow') }[journey.pace]].filter(Boolean).join(' · ')
  return <section className="league-town league-road" data-town={inTown || undefined} aria-labelledby="league-road-heading">
    {!!party.road?.receipts?.length && <div role="status" className="league-receipt league-road-receipt">{party.road.receipts.map(({ name, kind, amount }, index) =>
      <div key={index}>{name} · {kind === 'hp' ? amount ? t('−' + amount + ' PV', '−' + amount + ' HP') : t('Sem dano', 'No damage')
        : kind === 'fatigue' ? amount ? t('+1 Fadiga', '+1 Fatigue') : t('Sem Fadiga adicional', 'No extra Fatigue')
          : kind === 'rations' ? t('Rações +' + amount, 'Rations +' + amount)
            : t('Materiais · ' + amount * 5 + ' pratas', 'Materials · ' + amount * 5 + ' silver')}</div>)}</div>}
    <div className="league-road-top">
      <h2 id="league-road-heading">{heading}</h2>
      {!inTown && <span>{t(`Dia ${date.day} · Jornada ${date.shift}`, `Day ${date.day} · Shift ${date.shift}`)}</span>}
    </div>
    <div className="league-road-body">
      <JourneyMap here={here} destination={pending?.destination} />
      <div className="league-road-options">
        {strandedOutcome(party) ? <LeagueStranded party={party} save={save} /> : <>
        {inTown && !!tired.length && <p className="league-depart"><strong>{t('Fadiga', 'Fatigue')}</strong> · {tired.join(' · ')}</p>}
        {inTown && expedition && <div className="league-haul">
          <strong>{faces?.[0] === 1 && faces[1] === 2 ? t('Desvio · A expedição continua', 'Detour · Expedition still in progress')
            : t('A expedição continua', 'Expedition still in progress')}</strong>
          <span>{t(`O grupo não avançou. Saia e volte a Llerirell para receber +${expedition.marks.length} XP por herói.`,
            `No ground gained. Leave and return to Llerirell to collect +${expedition.marks.length} XP per Hero.`)}</span>
          <ExpeditionGoals expedition={expedition} road />
        </div>}
        {inTown && allAble && !expedition && !tired.length && <p className="league-depart">{t('Escolha o navegador e o ritmo. A entrada nas ruínas é opcional.',
          'Choose your navigator and pace. You decide when to enter the ruins.')}</p>}
        {!pending && <LeaguePetrification party={party} submit={(_, heroes) => save({ ...party, heroes })} />}
        {pending && <RoadResolution party={party} save={save} />}
        {!pending && !inTown && expedition && bringHome && <div className="league-haul">
          <Coins size={18} aria-hidden="true" />
          <strong>{t('Tesouro coletado', 'Treasure collected')} · <ExpeditionTreasure expedition={expedition} /></strong>
          <ExpeditionGoals expedition={expedition} road />
          <span>{t(`Em Llerirell · +${expedition.marks.length} XP por herói`, `In Llerirell · +${expedition.marks.length} XP per Hero`)}</span>
        </div>}
        {!pending && !inTown && !bringHome && (!atRuins || canEnter) && <p className="league-depart">{atRuins
          ? t('Entre ou prepare o grupo aqui fora.', 'Enter or prepare the party outside.')
          : t(`Faltam ${formatTravelDistance(ruinsDistance - here, english)} até as ruínas.`, `${formatTravelDistance(ruinsDistance - here, english)} to the ruins.`)}</p>}
        {!pending && <div className="league-party-actions">
          {canEnter && <Button variant={bringHome ? 'outlined' : 'contained'}
            disabled={!party.heroes.some((hero) => !hero.stoneCurse && !!leagueCombatHero(hero).hp)}
            onClick={() => {
              const entered = enterExploration(party, startingLayouts)
              if (!entered || !save(entered)) setError(true)
            }}>{t('Entrar nas ruínas', 'Enter the ruins')}</Button>}
          {!atRuins && <Button disabled={!allAble || !navigator} variant={atTown || !bringHome ? 'contained' : 'outlined'} startIcon={<Compass size={16} aria-hidden="true" />}
            aria-haspopup="dialog" onClick={() => open(1)}>{t('Rumo às ruínas', 'Head to the ruins')}</Button>}
          {!atTown && <Button disabled={!canReturn || !navigator} variant={bringHome || !canEnter && atRuins ? 'contained' : 'outlined'} startIcon={<Footprints size={16} aria-hidden="true" />}
            aria-haspopup="dialog" onClick={() => open(-1)}>{t('Voltar a Llerirell', 'Return to Llerirell')}</Button>}
          {!atTown && <Button startIcon={<Tent size={16} aria-hidden="true" />} aria-haspopup="dialog" onClick={() => setCamp(true)}>{t('Descansar na estrada', 'Rest on the road')}</Button>}
          {!atTown && <Button startIcon={<Leaf size={16} aria-hidden="true" />} disabled={!foragers.length} aria-haspopup="dialog" onClick={() => {
            setError(false); setSelectedForagers(foragers.length === 1 ? [foragers[0].hero.id] : []); setForaging(true)
          }}>{t('Coletar na estrada', 'Forage on the road')}</Button>}
        </div>}
        {!pending && (reshaped ? <p role="status">{t('As ruínas mudaram ao amanhecer.', 'The ruins shifted at dawn.')}</p>
          : atRuins && party.exploration?.collapse && <p className="quiet">{t('A masmorra desabou.', 'The dungeon collapsed.')}</p>)}
        {!pending && travelers.map(({ hero, name, obstacle, healer }) => obstacle && <div key={hero.id}>
          <p className="quiet">{name} · {obstacle} · {hero.stoneCurse && canReturn && navigator && !atTown
            ? t('Pode voltar com o grupo.', 'Can be carried home.')
            : t('Não pode viajar.', 'Cannot travel.')}</p>
          {healer && <LeagueLayHands hero={healer.id} party={party}
            treatment={{ id: hero.id, label: healer.choices.name + ' · ' + t('Imposição de Mãos', 'Lay on Hands') + ' · 1 Mana' }}
            save={next => {
              if (!save(next)) return false
              setTreatment(next.lastHands)
              return true
            }} />}
        </div>)}
        {treatment && treatment === party.lastHands && <p className="league-receipt" role="status">{handsResult(party, treatment, english)}</p>}
        {!pending && !travelers.length && <p className="quiet">{t('Sem navegador disponível.', 'No navigator available.')}</p>}
        {(weather?.fog || weather?.storm || weather?.heat || weather?.cold) && <ul className="league-weather">
          {weather.fog && <li>{t('Visão prejudicada', 'Obscured sight')} · Cd{weather.fog}</li>}
          {weather.storm && <li>{t('Tempestade', 'Storm')} · Cd{weather.storm}</li>}
          {weather.cold && <li>{t('Frio extremo', 'Extreme cold')} · Cd{weather.cold}</li>}
          {weather.heat && <li>{t('Calor extremo', 'Extreme heat')} · Cd{weather.heat}</li>}
        </ul>}
        </>}
      </div>
    </div>
    {!inTown && <LeaguePartyRoster members={party.heroes} heroes={party.heroes.map(hero => leagueCombatHero(hero))}
      selected={pending?.find?.hero ?? pending?.checks[0]?.hero} locked={!!pending} select={equip} />}
    {faces && <div className="league-road-result">
      <strong>{t('Última viagem', 'Last trip')}{lastJourney && ' · ' + lastJourney}</strong>
      <DiceResults result={{ capped: false, groups: [{ sides: 66, dice: [faces] }] }} />
      <p>{faces[0] === 1 && faces[1] === 1 && !pending?.checks.some(check => check.kind === 'reflex') ? t('Perigo resolvido.', 'Hazard resolved.')
        : faces[0] === 1 && faces[1] === 2 && !pending?.checks.some(check => check.kind === 'survival') ? t('Navegação resolvida.', 'Navigation resolved.')
          : roadResult(faces[0] * 10 + faces[1])?.result[english ? 1 : 0]}</p>
      {previousRoll?.discarded !== undefined && <small className="quiet">{t(`Dado descartado: ${previousRoll.discarded}`, `Discarded die: ${previousRoll.discarded}`)}</small>}
      {!pending && previousRoll?.harm !== undefined && <small className="quiet">{t(`Dano ambiental antes da Armadura: ${previousRoll.harm}`, `Environmental damage before Armor: ${previousRoll.harm}`)}</small>}
    </div>}
    {direction && !pending && <PlayDialog title={direction === 1 ? t('Viajar até as ruínas', 'Travel toward the ruins')
      : t('Voltar a Llerirell', 'Return to Llerirell')} open onClose={() => setDirection(undefined)} footer={<>
      <Button onClick={() => setDirection(undefined)}>{t('Cancelar', 'Cancel')}</Button>
      <Button variant="contained" disabled={!canTravel || distance === 0} onClick={travel}>{t('Viajar por uma Jornada', 'Travel one Shift')}</Button>
    </>}>
      <div className="league-road-forecast">
        <JourneyMap here={here}>
          <div aria-live="polite">
            <strong>{formatTravelDistance(distance, english)} · {t(`1 Jornada → Dia ${end.day}, Jornada ${end.shift}`, `1 Shift → Day ${end.day}, Shift ${end.shift}`)}</strong><br />
            {weather?.storm ? t('Tempestade · metade da distância. ', 'Storm · half distance. ') : ''}
            {remaining ? t('Ainda faltam ', 'Remaining distance · ') + formatTravelDistance(remaining, english)
              : direction === 1 ? t('Chegada ao exterior das ruínas.', 'Arrive outside the ruins.') : t('Chegada a Llerirell.', 'Arrive in Llerirell.')}
            {!!merchants.length && <div>{merchants.join(', ')} · {t('Em alta · +1 Sorte', 'Line Goes Up · +1 Luck')}</div>}
          </div>
        </JourneyMap>
      </div>
      <ChoiceField className="field league-navigator" label={t('Navegador', 'Navigator')}>
        <Selection value={navigator ? String(navigator.hero.id) : ''} onChange={(value) => setNavigator(Number(value))}>
          {navigators.map(({ hero, speed, name, scout, difficulty, edge }) => <ChoiceOption key={hero.id} value={String(hero.id)}>
            {name} · {formatTravelDistance(speed, english)} / {t('Jornada', 'Shift')} · {scout
              ? t('Não se perde', 'Cannot get lost')
              : t('Sobrevivência ', 'Survival ') + (difficulty ?? '—') + (edge > 0 ? t(' com Favor', ' Favored') : edge < 0 ? t(' com Desvantagem', ' Hindered') : '')}
          </ChoiceOption>)}
        </Selection>
      </ChoiceField>
      <ChoiceField label={t('Ritmo', 'Pace')}>
        <Selection value={pace} onChange={(value) => { if (value === 'slow' || value === 'normal' || value === 'fast') setPace(value) }}>
          <ChoiceOption value="slow">{t('Lento · metade da distância', 'Slow · half distance')}</ChoiceOption>
          <ChoiceOption value="normal">{t('Normal', 'Normal')}</ChoiceOption>
          <ChoiceOption value="fast">{t('Rápido · dobro da distância', 'Fast · double distance')}</ChoiceOption>
        </Selection>
      </ChoiceField>
      <p className="quiet">{pace === 'normal' ? t('Complicações em d66. Em ritmo lento, heróis aptos podem coletar.', 'Roll d66 for complications. At Slow pace, able Heroes can forage.')
        : pace === 'fast' ? t('Mais risco de complicações. Descarte o maior de 3d6.', 'Higher risk of complications. Discard the highest of 3d6.')
          : t('Menos risco de complicações. Descarte o menor de 3d6.', 'Lower risk of complications. Discard the lowest of 3d6.')}</p>
      {!!scouts.length && <p>{scouts.join(', ')} · {t('Batedor · coleta em qualquer ritmo e ganha 1 Dado de Estudo por Jornada de viagem.',
        'Scout · forage at any pace and gain 1 Studied Die per travel Shift.')}</p>}
      {foragerChoices}
      {!!fatigued.length && <p className="warning">{t(`1 Fadiga para ${fatigued.join(', ')}. Com Fadiga 5, os PV ficam em 0.`,
        `1 Fatigue for ${fatigued.join(', ')}. At Fatigue 5, HP drops to 0.`)}</p>}
      {travelers.some(({ hero }) => hero.sickness && !hero.fallen) && <p className="warning">
        {t('O dano por enjoo continua durante a viagem. Se um herói cair, o grupo para neste local.',
          'Sickness damage continues during travel. If a Hero falls, the party stays here.')}</p>}
      {error && <Toast severity="error" onDismiss={() => setError(false)}>{t('A viagem não foi salva.', 'The journey was not saved.')}</Toast>}
    </PlayDialog>}
    {foraging && !atTown && !pending && <PlayDialog title={t('Coletar na estrada', 'Forage on the road')} open onClose={() => setForaging(false)} footer={<>
      <Button onClick={() => setForaging(false)}>{t('Cancelar', 'Cancel')}</Button>
      <Button variant="contained" disabled={!selected.length} onClick={forage}>{t('Coletar por uma Jornada', 'Forage one Shift')}</Button>
    </>}>
      <p>{t(`O grupo permanece aqui até o dia ${end.day}, Jornada ${end.shift}.`, `The party stays here until Day ${end.day}, Shift ${end.shift}.`)}</p>
      {foragerChoices}
      {travelers.some(({ hero }) => hero.sickness && !hero.fallen) && <p className="warning">
        {t('O dano por enjoo continua durante a coleta.', 'Sickness damage continues while foraging.')}</p>}
      {error && <Toast severity="error" onDismiss={() => setError(false)}>{t('A atividade não foi salva.', 'The activity was not saved.')}</Toast>}
    </PlayDialog>}
    {camp && !atTown && !pending && <TownRest party={party} camp save={save} close={() => setCamp(false)} />}
  </section>
}
