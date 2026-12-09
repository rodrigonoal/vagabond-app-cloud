import { useState } from 'react'
import { formatTravelDistance, feetPerSquare } from '@vagabond/domain/distance'
import { useLanguage, useT } from '../sheet/language'
import { DungeonMap } from './Scene'
import { dungeonTrap } from './icemark-traps'
import { roomFind } from './icemark-room-search'
import { surveyResults } from './DungeonPassages'
import { MissionBrief, WeatherSummary } from './CampaignPanels'
import { RegionalMap } from './CampaignMap'
import { IcemarkMap } from './IcemarkMap'
import { icemarkOrigins } from './icemark-world'
import { enemyRealmName, mainOrder, mainReputation, mainTitles } from './icemark-missions'
import { icemarkArtifacts } from './icemark-world'
import { structureNames } from './icemark-settlements'
import { knownIceguard } from './icemark-people'
import { knownWarbandEnemies } from './icemark-warband'
import { dragonOccupationTitle, dragonTreasure } from './dragon-occupation'
import { checkPassed, checkTotal } from './checks'
import { procedures } from './catalog'
import { calendar, canRemoveMember, encounterEndings, epicCompleted, locationFor, mainStage, occupiedByDragons, outcomeLabels, routeDestinations } from './engine'
import type { Command, SoloState } from './engine'
import type { HeroLink } from './PlayArea'
import { isLocalSheetLink } from './library'
import type { Library } from './library'
import { SessionWrapUp } from './SessionWrapUp'

type Send = (command: Command) => Promise<boolean>

export function Company({ state, heroes, importHero, exportHero, inspectHero, send, onPlay, onRewards }: {
  state: SoloState; heroes: HeroLink[]; importHero: (file: File) => void
  exportHero: (id: string) => void; inspectHero: (id: string) => void; send: Send; onPlay: () => void; onRewards?: () => void
}) {
  const t = useT()
  const english = useLanguage() === 'en'
  const unavailable = state.party.filter(id => !heroes.some(hero => hero.id === id))
  return <section className="solo-panel" aria-labelledby="solo-company-heading">
    <h2 id="solo-company-heading">{t('Companhia', 'Company')}</h2>
    <div className="solo-company-tools">
      <label className="field">{t('Adicionar backup de ficha', 'Add character backup')}
        <input type="file" accept=".json,application/json" onChange={event => {
          const selected = event.currentTarget.files?.[0]
          event.currentTarget.value = ''
          if (selected) importHero(selected)
        }} />
      </label>
      {onRewards && <button className="button" type="button" onClick={onRewards}>{t('Recompensas da campanha', 'Campaign rewards')}</button>}
      <a href="#ficha" target="_blank" rel="noopener">{t('Abrir ficha local', 'Open local sheet')}</a>
    </div>
    {!heroes.length && <p className="quiet">{t('Nenhuma ficha válida disponível.', 'No valid character sheets available.')}</p>}
    {state.pending && heroes.some(hero => !state.party.includes(hero.id)) && <div className="solo-actions solo-route-hint">
      <p>{t('Conclua ou cancele o procedimento em andamento para vincular uma ficha.',
        'Finish or cancel the current procedure to link a character sheet.')}</p>
      <button type="button" className="text-button" onClick={onPlay}>{t('Voltar a Jogar', 'Back to Play')}</button>
    </div>}
    {state.party.some(id => !canRemoveMember(state, id)) && <p className="solo-route-hint">
      {t('Resolva a viagem ou o encontro em Jogar para remover os membros envolvidos.',
        'Resolve travel or the encounter in Play to remove the members involved.')}</p>}
    {[true, false].map(linked => {
      const group = heroes.filter(hero => state.party.includes(hero.id) === linked)
      if (!linked && !group.length) return null
      return <section key={String(linked)} className="solo-company-group">
        <h3>{linked ? t('Membros', 'Members') : t('Fichas disponíveis', 'Available sheets')}</h3>
        {group.length ? <ul className="solo-records">{group.map(hero => <li key={hero.id} data-member={linked}>
          <div className="solo-record-heading"><h3>{hero.name}</h3>
            <span>{linked ? t('Na companhia', 'In the company') : isLocalSheetLink(hero.id)
              ? t('Ficha local', 'Local sheet') : t('Backup de ficha', 'Character backup')}</span>
          </div>
          {state.detentions?.[hero.id] && <p className="warning">{state.detentions[hero.id]!.released
            ? t('Soltura confirmada. Reencontre em ', 'Released. Rejoin at ') : t('Detenção em ', 'Detained at ')}
            {locationFor(state, state.detentions[hero.id]!.site)?.name[english ? 1 : 0]}
            {!state.detentions[hero.id]!.released && ' · ' + calendar(state.detentions[hero.id]!.releaseAt, english)}</p>}
          {state.urbanHistory?.[hero.id]?.banned?.length ? <p className="quiet">{t('Furto proibido em ', 'Barred from pickpocketing at ')}
            {state.urbanHistory[hero.id]!.banned!.map(site => locationFor(state, site)?.name[english ? 1 : 0]).join(' · ')}</p> : null}
          {state.urbanHistory?.[hero.id]?.wounds && <p className="warning">{t('Sangramento', 'Bleeding')}</p>}
          <dl className="solo-company-metrics">
            <div><dt>{t('Nível', 'Level')}</dt><dd>{hero.level}</dd></div>
            <div><dt>{t('PV', 'HP')}</dt><dd>{hero.hp ?? '—'}{hero.maxHp !== null && ' / ' + hero.maxHp}</dd></div>
            <div><dt>{t('Mana', 'Mana')}</dt><dd>{hero.mana ?? '—'}</dd></div>
            <div><dt>{t('Sorte', 'Luck')}</dt><dd>{hero.luck ?? '—'}</dd></div>
            <div><dt>{t('Fadiga', 'Fatigue')}</dt><dd>{hero.fatigue}</dd></div>
            <div><dt>{t('Viagem por Jornada', 'Travel per Shift')}</dt><dd>{formatTravelDistance(hero.speed === null ? null : hero.speed / feetPerSquare, english)}</dd></div>
          </dl>
          <div className="solo-actions">
            <button type="button" className={linked ? 'button solo-danger' : 'button'} disabled={linked ? !canRemoveMember(state, hero.id) : !!state.pending || !!state.detentions?.[hero.id]}
              onClick={() => send({ type: linked ? 'unlink' : 'link', hero: hero.id })}>
              {linked ? t('Remover da companhia', 'Remove from company') : t('Vincular ficha', 'Link sheet')}
            </button>
            <button type="button" className="button" onClick={() => inspectHero(hero.id)}>{t('Consultar ficha', 'View sheet')}</button>
            {!isLocalSheetLink(hero.id) && <button type="button" className="button" onClick={() => exportHero(hero.id)}>
              {t('Baixar ficha', 'Download sheet')}
            </button>}
          </div>
        </li>)}</ul> : <p className="quiet">{t('Nenhum membro com ficha disponível.', 'No members with an available sheet.')}</p>}
      </section>
    })}
    {unavailable.length > 0 && <div className="solo-actions">
      <p role="status" className="warning">{t('A ficha local vinculada mudou ou está indisponível neste navegador.',
        'The linked local sheet changed or is unavailable in this browser.')}</p>
      {unavailable.map(id => <button key={id} type="button" className="button solo-danger" disabled={!canRemoveMember(state, id)}
        onClick={() => send({ type: 'unlink', hero: id })}>{t('Remover vínculo indisponível', 'Remove unavailable link')}</button>)}
    </div>}
  </section>
}

export function Missions({ state }: { state: SoloState }) {
  const t = useT()
  const stage = mainStage(state)
  const epic = epicCompleted(state)
  return <section className="solo-panel" aria-labelledby="solo-missions-heading">
    <h2 id="solo-missions-heading">{t('Missões', 'Missions')}</h2>
    {state.geographicHome && <section className="solo-card" aria-label={t('Campanha de Icemark', 'Icemark campaign')}>
      <h3>{t('Missões principais', 'Main missions')}</h3>
      <p>{t('Audiência com o governante · reputação', 'Audience with the ruler · reputation')} {state.reputation} / {mainReputation}</p>
      <ol>{mainOrder.map((kind, index) => <li key={kind}>{t(...mainTitles[kind])}{index < stage && ' · ' + t('Concluída', 'Completed')}</li>)}</ol>
      <h3>{t('Missão épica', 'Epic mission')}</h3>
      <p>{epic ? t('Lorde de Icemark · direito de governar uma futura fortaleza', 'Lord of Icemark · right to rule a future stronghold')
        : t('Complete as duas primeiras missões principais e peça audiência em Glormane com reputação 50.',
          'Complete the first two main missions and request an audience at Glormane with reputation 50.')}</p>
      {Boolean(state.artifacts?.length) && <ul aria-label={t('Artefatos recuperados', 'Recovered artifacts')}>
        {icemarkArtifacts.filter(place => state.artifacts?.includes(place.id)).map(place => <li key={place.id}>{place.artifact}</li>)}
      </ul>}
    </section>}
    {!state.missions.length && <p>{t('Obtenha uma missão ao visitar o assentamento.', 'Get a mission when you visit the settlement.')}</p>}
    <ul className="solo-records">{[...state.missions].reverse().map(mission =>
      <li key={mission.id}><MissionBrief mission={mission} state={state} expanded /></li>)}</ul>
  </section>
}

export function World({ state, send, onTravel, onPlay, plannedDestination }: {
  state: SoloState; send: Send; onTravel?: (id: string) => void; onPlay: () => void; plannedDestination?: string
}) {
  const t = useT()
  const language = useLanguage()
  const [name, setName] = useState('')
  const [segments, setSegments] = useState(4)
  const [origin, setOrigin] = useState(icemarkOrigins[0]!.id)
  const [inspected, setInspected] = useState(state.current)
  const place = locationFor(state, inspected)
  const occupied = occupiedByDragons(state, place?.id)?.witnessedAt !== undefined
  const knownOpponents = [
    ...knownIceguard(state.namedIceguards).map(person => ({ ...person, roleLabel: t(person.role[0], person.role[1]) + ' · ' + t('Guarda do Gelo', 'Iceguard') })),
    ...knownWarbandEnemies(state.namedWarbands).map(person => ({ ...person, roleLabel: t(person.role[0], person.role[1]) })),
  ]
  const regions = new Map(state.missions.flatMap(mission => mission.kind === 'infestation' ? [[mission.destination, mission.objectiveDone] as const] : []))
  const patrons = Object.values(state.patrons ?? {}).sort((left, right) => right.lastSeen - left.lastSeen)
  const canTravelTo = onTravel && place && (!state.travel || state.travel.target === place.id)
    && routeDestinations(state).some(neighbor => neighbor.id === place.id)
  const start = !state.current && !state.pending ? async (site: string) => {
    if (await send({ type: 'startIcemark', site, urbanSettlements: true })) onPlay()
  } : undefined
  return <section className="solo-panel" aria-labelledby="solo-world-heading">
    <h2 id="solo-world-heading">{t('Mundo', 'World')}</h2>
    <div className="solo-world-overview">
      <div className="solo-world-route">
        <h3>{t('Rotas da campanha', 'Campaign routes')}</h3>
        {start && <div className="solo-card solo-start">
          <h3>{t('Começar em Icemark', 'Start in Icemark')}</h3>
          <label className="field">{t('Assentamento inicial', 'Starting settlement')}
            <select value={origin} onChange={event => setOrigin(event.currentTarget.value)}>
              {icemarkOrigins.map(place => <option value={place.id} key={place.id}>{place.name} · {place.hex}</option>)}
            </select>
          </label>
          <button type="button" className="button solo-primary" onClick={() => void start(origin)}>
            {t('Começar campanha aqui', 'Start campaign here')}</button>
        </div>}
        {state.current && <RegionalMap state={state} selected={plannedDestination} onTravel={onTravel} onInspect={setInspected} inspected={inspected}
          action={state.current && !onTravel && <button className="text-button" type="button" onClick={onPlay}>
            {t('Ver próxima ação em Jogar', 'See next action in Play')}</button>} />}
      </div>
      <aside className="solo-world-inspector" aria-label={t('Informações do local', 'Location information')}>
        {place && <div className="solo-card">
          <h3>{t(...place.name)}</h3>
          <p>{t(...place.description)}</p>
          <p className="quiet">{place.id === state.current ? t('Local atual', 'Current location')
            : place.visited ? t('Visitado', 'Visited') : t('Por visitar', 'Unvisited')}</p>
          {state.geographicHome && place.visited && place.realm && <p>{t('Afiliação', 'Affiliation')} · {place.realm === 'dwarven'
            ? t('Reino dos Anões', 'Dwarven Kingdom') : t(...enemyRealmName[place.realm])}</p>}
          {occupied && <p className="warning">{t(...dragonOccupationTitle)} · {t('Assentamento evacuado. Serviços fechados.', 'Settlement evacuated. Services closed.')}</p>}
          {place.settlement && <div>
            <h4>{t('Estabelecimentos conhecidos', 'Known establishments')}</h4>
            <ul className="solo-establishments">{place.settlement.establishments.map(item => <li key={item}>{t(structureNames[item][0], structureNames[item][1])}</li>)}</ul>
          </div>}
          {state.geographicHome && place.visited && place.settlementType && !place.settlement && !occupied &&
            <p className="quiet">{t('Estabelecimentos por registrar.', 'Establishments to be discovered.')}</p>}
          {place.hazardous && <p>{t('Terreno perigoso · metade do avanço', 'Hazardous terrain · half progress')}</p>}
          {canTravelTo && <button type="button" className="button solo-primary" onClick={() => onTravel(place.id)}>
            {t('Planejar viagem', 'Plan travel')}</button>}
        </div>}
        {state.weather.length > 0 && <div className="solo-card"><WeatherSummary state={state} /></div>}
        {!state.geographicHome && <IcemarkMap onStart={start} />}
        {state.current && !state.geographicHome && <label className="solo-map-grid-option"><input type="checkbox" checked={state.icemark !== false}
          onChange={event => void send({ type: 'mapBackground', icemark: event.currentTarget.checked })} />
          {t('Usar Icemark como fundo das rotas', 'Use Icemark as the route background')}</label>}
      </aside>
    </div>
    {!state.locations.length && <p>{t('O mapa começa no assentamento inicial.', 'The map starts at the initial settlement.')}</p>}
    <ul className="solo-map" aria-label={t('Locais e conexões', 'Locations and connections')}>
      {state.locations.map(location => <li key={location.id} data-current={location.id === state.current}>
        <div className="solo-record-heading"><h3>{t(...location.name)}</h3>
          <span>{location.id === state.current ? t('Local atual', 'Current location')
            : location.visited ? t('Visitado', 'Visited') : t('Por visitar', 'Unvisited')}</span>
        </div>
        <p>{t(...location.description)}</p>
        {occupiedByDragons(state, location.id)?.witnessedAt !== undefined && <p className="warning">{t(...dragonOccupationTitle)}</p>}
        {regions.has(location.id) && <p>{regions.get(location.id) ? t('Região libertada', 'Region cleared') : t('Região ocupada', 'Occupied region')}</p>}
        <p className="quiet">{t('Conexões', 'Connections')} · {routeDestinations(state, location.id).map(place => t(...place.name)).join(' · ') || '—'}</p>
        {location.hazardous && <p className="quiet">{t('Terreno perigoso · metade do avanço', 'Hazardous terrain · half progress')}</p>}
        {state.geographicHome && onTravel && location.id !== state.current && (!state.travel || state.travel.target === location.id) &&
          <button type="button" className="text-button" onClick={() => onTravel(location.id)}>{t('Viajar até', 'Travel to')} {t(...location.name)}</button>}
        {location.dungeon && <DungeonMap place={location} state={state} />}
      </li>)}
    </ul>
    {!!patrons.length && <section className="solo-world-people" aria-labelledby="solo-court-people">
      <h3 id="solo-court-people">{t('Governantes conhecidos', 'Known rulers')}</h3>
      <ul className="solo-records">{patrons.map(patron => {
        const site = locationFor(state, patron.site)
        return <li key={patron.id}>
          <div className="solo-record-heading"><strong>{t(...patron.name)}{site && ' · ' + t(...site.name)}</strong>
            <span>{patron.meetings} {t(patron.meetings === 1 ? 'audiência' : 'audiências', patron.meetings === 1 ? 'audience' : 'audiences')}</span></div>
          <p>{t(...patron.role)}{patron.description && ' · ' + t(...patron.description)}</p>
          <small>{t('Última audiência', 'Last audience')} · {calendar(patron.lastSeen, language === 'en')}</small>
        </li>
      })}</ul>
    </section>}
    {!!knownOpponents.length && <section className="solo-world-people" aria-labelledby="solo-world-people">
      <h3 id="solo-world-people">{t('Inimigos nomeados conhecidos', 'Known named enemies')}</h3>
      <ul className="solo-records">{knownOpponents.map(person => <li key={person.id}>
        <div className="solo-record-heading"><strong>{person.name}</strong>
          <span>{'captured' in person && person.captured ? t('Capturado', 'Captured')
            : person.defeatedAt !== undefined ? t('Derrotado', 'Defeated') : t('Encontrado', 'Encountered')}</span></div>
        <p>{person.roleLabel}{' · '}{locationFor(state, person.site)?.name[language === 'en' ? 1 : 0]}</p>
        <p className="quiet">{t('Encontros', 'Encounters')} {person.sightings} · Icemark p. {person.page}</p>
      </li>)}</ul>
    </section>}
    <h3>{t('Relógios', 'Clocks')}</h3>
    <ul className="solo-records solo-clocks">
      {state.clocks.map((clock, index) => <li key={index}>
        <strong>{clock.name}</strong>
        <progress value={clock.filled} max={clock.segments} aria-label={clock.name} />
        <span>{clock.filled}/{clock.segments}</span>
        <div className="solo-actions">
          <button type="button" className="button" disabled={clock.filled === 0} onClick={() => send({ type: 'tick', index, filled: clock.filled - 1 })}>
            {t('Recuar', 'Rewind')}
          </button>
          <button type="button" className="button" disabled={clock.filled === clock.segments}
            onClick={() => send({ type: 'tick', index, filled: clock.filled + 1 })}>{t('Avançar', 'Advance')}</button>
        </div>
      </li>)}
    </ul>
    <form className="solo-inline" onSubmit={async event => {
      event.preventDefault()
      if (name.trim() && await send({ type: 'clock', name, segments })) setName('')
    }}>
      <label className="field">{t('Nome do relógio', 'Clock name')}
        <input required maxLength={100} value={name} onChange={event => setName(event.currentTarget.value)} />
      </label>
      <label className="field">{t('Segmentos', 'Segments')}
        <input required min={2} max={12} type="number" value={segments} onChange={event => setSegments(Number(event.currentTarget.value))} />
      </label>
      <button className="button">{t('Criar relógio', 'Create clock')}</button>
    </form>
  </section>
}

export function Journal({ state, send, heroes }: { state: SoloState; send: Send; heroes: HeroLink[] }) {
  const t = useT()
  const english = useLanguage() === 'en'
  const [note, setNote] = useState('')
  const [closingSession, setClosingSession] = useState(false)
  const [view, setView] = useState<'all' | 'story' | 'mechanical'>('all')
  const [editing, setEditing] = useState<{ index: number; text: string }>()
  type Group = { session: number; place: string; events: { entry: SoloState['journal'][number]; index: number }[] }
  const days = new Map<string, Group[]>()
  const ordered = state.journal.map((entry, index) => ({ entry, index }))
    .sort((a, b) => b.entry.at - a.entry.at || b.index - a.index)
  for (const record of ordered) {
    const { entry } = record
    if (view === 'mechanical' && entry.editable || view === 'story' && entry.id === 'countdown') continue
    const day = calendar(entry.at, english).split(' · ')[0]!
    const place = entry.place ? t(...entry.place) : t('Local ainda desconhecido', 'Location still unknown')
    const groups = days.get(day) ?? []
    const previous = groups.at(-1)
    if (previous?.session === entry.session && previous.place === place) previous.events.push(record)
    else groups.push({ session: entry.session, place, events: [record] })
    days.set(day, groups)
  }
  return <section className="solo-panel" aria-labelledby="solo-journal-heading">
    <div className="solo-record-heading">
      <h2 id="solo-journal-heading">{t('Diário', 'Journal')}</h2>
      <div className="solo-actions">
        <span role="status">{t('Sessão atual', 'Current session')} {state.session}</span>
        <button type="button" className="button" disabled={!!state.pending || state.journal.at(-1)?.session !== state.session}
          onClick={() => setClosingSession(true)}>{t('Encerrar sessão', 'End session')}</button>
      </div>
    </div>
    {closingSession && <SessionWrapUp key={state.session} state={state} heroes={heroes} send={send} close={() => setClosingSession(false)} />}
    <div className="solo-actions" role="group" aria-label={t('Exibição do diário', 'Journal view')}>
      {([
        ['all', t('Tudo', 'All')], ['story', t('Crônica', 'Chronicle')], ['mechanical', t('Registro mecânico', 'Mechanical log')],
      ] as const).map(([id, label]) => <button key={id} type="button" className="button" aria-pressed={id === view}
        onClick={() => setView(id)}>{label}</button>)}
    </div>
    {view !== 'mechanical' && <form className="solo-inline" onSubmit={async event => {
      event.preventDefault()
      if (note.trim() && await send({ type: 'note', text: note })) setNote('')
    }}>
      <label className="field">{t('Anotação', 'Note')}
        <textarea required rows={2} maxLength={1500} value={note} onChange={event => setNote(event.currentTarget.value)} />
      </label>
      <button className="button" disabled={!note.trim()}>{t('Registrar anotação', 'Record note')}</button>
    </form>}
    {!days.size && <p className="quiet">{t('Nenhum registro nesta exibição.', 'No entries in this view.')}</p>}
    {[...days].map(([day, groups]) => <section key={day} className="solo-journal-day">
      <h3>{day}</h3>
      {groups.map(({ session, place, events }) => <section key={events[0]!.index} className="solo-journal-group">
      <h4>{t('Sessão', 'Session')} {session} · {place}</h4>
      <ol className="solo-records">{events.map(({ entry, index }) => <li key={index}>
      <div className="solo-record-heading"><h5>{t(...entry.title)}</h5><time>{calendar(entry.at, english).split(' · ')[1]}</time></div>
      {entry.actor && <p>{heroes.find(hero => hero.id === entry.actor)?.name ?? entry.actor}</p>}
      {entry.patron && state.patrons?.[entry.patron] && <p>{t(...state.patrons[entry.patron]!.name)}</p>}
      {entry.detail && <p>{t(...entry.detail)}</p>}
      {editing?.index === index && entry.editable ? <form className="solo-review" onSubmit={async event => {
        event.preventDefault()
        if (await send({ type: 'editNote', index, text: editing.text })) setEditing(undefined)
      }}>
        <label className="field solo-notes">{t('Editar anotação', 'Edit note')}
          <textarea required maxLength={1500} rows={2} value={editing.text}
            onChange={event => setEditing({ index, text: event.currentTarget.value })} /></label>
        <div className="solo-actions solo-notes">
          <button type="submit" className="button solo-primary" disabled={!editing.text.trim()}>{t('Salvar anotação', 'Save note')}</button>
          <button type="button" className="text-button" onClick={() => setEditing(undefined)}>{t('Cancelar', 'Cancel')}</button>
        </div>
      </form> : <>
        {view !== 'mechanical' && entry.note && <p className="solo-entry-note">{entry.note}</p>}
        {entry.editable && <button className="text-button" type="button" onClick={() => setEditing({ index, text: entry.note ?? '' })}>
          {t('Editar anotação', 'Edit note')}</button>}
      </>}
      {view !== 'story' && entry.hazard && <details className="solo-guide-details">
        <summary>{entry.survey?.trap ? t(...dungeonTrap(entry.survey.trap)!.name) : entry.hazard.name} · {entry.survey?.trap && !dungeonTrap(entry.survey.trap)?.save
          ? t('Exposição direta', 'Direct exposure') : t('Testes de Reflexos', 'Reflex Saves')}</summary>
        {entry.hazard.faces && <p>d{entry.hazard.sides} · {entry.hazard.faces.join(' + ')}</p>}
        <ul>{entry.hazard.members.map(member => <li key={member.hero}>{heroes.find(hero => hero.id === member.hero)?.name ?? member.hero}
          {member.rolled === undefined ? ' · ' + (entry.survey?.trap && !dungeonTrap(entry.survey.trap)?.save
            ? t('Atingido', 'Hit') : t('Falha automática', 'Automatic failure')) : ` · ${member.d20s ? `2d20 ${member.d20s.join(', ')} →` : 'd20'} ${member.d20} · ${member.rolled} / ${member.difficulty}`}
          {member.sickened ? ' · ' + t('Enjoado', 'Sickened') : !entry.survey?.trap || dungeonTrap(entry.survey.trap)?.save
            ? ' · ' + (member.passed ? t('Êxito', 'Success') : t('Falha', 'Failure')) : ''}
          {member.harm > 0 && ` · ${member.hp} → ${member.nextHp} ${t('PV', 'HP')}`}
          {member.plotArmor && ' · ' + t('Armadura de Enredo', 'Plot Armor')}</li>)}</ul>
      </details>}
      {view !== 'story' && entry.roomSearch?.dice && <p className="quiet">{entry.roomSearch.secret ? 'T50' : 'T49'} · 2d10 · {entry.roomSearch.dice.join(' + ')}
        {entry.roomSearch.quantity && ' / d' + roomFind(entry.roomSearch.dice, entry.roomSearch.secret)?.quantity + ' · ' + entry.roomSearch.quantity}</p>}
      {entry.roomSearch?.note && <p>{entry.roomSearch.note}</p>}
      {view !== 'story' && !!entry.tensionEffects?.length && <ul>
        {entry.tensionEffects.map(({ hero, fatigue }) => <li key={hero}>
          {heroes.find(member => member.id === hero)?.name ?? hero} · {t('Fadiga', 'Fatigue')} {fatigue} → {Math.min(5, fatigue + 1)}
        </li>)}
      </ul>}
      {entry.ending && <p><strong>{t(encounterEndings[entry.ending].label[0], encounterEndings[entry.ending].label[1])}</strong></p>}
      {view !== 'story' && entry.tactical && <p className="quiet">
        {t('Rodadas', 'Rounds')} · {entry.tactical.rounds}
        {entry.tactical.enemies.map(enemy => ' / ' + enemy.name + ' · ' + enemy.hp + '/' + enemy.maxHp + ' ' + t('PV', 'HP'))}</p>}
      {view !== 'story' && !!entry.tactical?.attacks?.length && <details className="solo-guide-details">
        <summary>{t('Ataques da companhia', 'Company attacks')}</summary>
        <ol>{entry.tactical.attacks.map(({ round, text }, index) => <li key={index}>
          {t('Rodada', 'Round')} {round} · {t(...text)}
        </li>)}</ol>
      </details>}
      {view !== 'story' && !!entry.tactical?.opposition?.length && <details className="solo-guide-details">
        <summary>{t('Turnos dos inimigos', 'Enemy turns')}</summary>
        <ol>{entry.tactical.opposition.map(({ round, text }, index) => <li key={index}>
          {t('Rodada', 'Round')} {round} · {t(...text)}
        </li>)}</ol>
      </details>}
      {view !== 'story' && !!entry.tactical?.health?.length && <details className="solo-guide-details">
        <summary>{t('Alterações de PV no combate', 'HP changes in combat')}</summary>
        <ol>{entry.tactical.health.map(({ name, round, before, after }, index) => <li key={index}>
          {t('Rodada', 'Round')} {round} · {name} · {before} → {after} {t('PV', 'HP')}
        </li>)}</ol>
      </details>}
      {view !== 'story' && entry.breather?.length && <ul>
        {entry.breather.map(({ hero, hp, nextHp, rationFrom }) => <li key={hero}>
          {heroes.find(member => member.id === hero)?.name ?? hero} · {hp} → {nextHp} {t('PV', 'HP')}
          {' · '}{t('1 ração de ', '1 ration from ')}{heroes.find(member => member.id === rationFrom)?.name ?? rationFrom}
        </li>)}
      </ul>}
      {view !== 'story' && entry.journeyEffects?.some(effect => effect.fatigue || effect.food === 'ration' || effect.result === 'hungry') && <ul>
        {entry.journeyEffects.filter(effect => effect.fatigue || effect.food === 'ration' || effect.result === 'hungry').map(effect => <li key={effect.hero}>
          {heroes.find(hero => hero.id === effect.hero)?.name ?? effect.hero}
          {effect.fatigue !== 0 && (' · ' + (effect.fatigue > 0 ? '+' : '−') + '1 ' + t('Fadiga', 'Fatigue'))}
          {effect.food === 'ration' && ' · ' + t('1 ração consumida', '1 ration consumed')}
          {effect.rationFrom && (' · ' + t('Ração de ', 'Ration from ') + (heroes.find(hero => hero.id === effect.rationFrom)?.name ?? effect.rationFrom))}
          {effect.result === 'hungry' && ' · ' + t('Sem ração na carga', 'No carried rations')}
        </li>)}
      </ul>}
      {view !== 'story' && entry.dragonSpoils && <details className="solo-guide-details">
        <summary>{t('Espólios dos dragões', 'Dragon spoils')} · {dragonTreasure(entry.dragonSpoils).scales} {t('escamas', 'scales')}</summary>
        <ol>{entry.dragonSpoils.map(({ face, quantity }, index) => <li key={index}>d6 · {face}
          {quantity && (' / ' + quantity.join(' + '))}</li>)}</ol>
      </details>}
      {view !== 'story' && entry.survey && surveyResults(entry.survey, t) && <p className="quiet">{surveyResults(entry.survey, t)}</p>}
      {view !== 'story' && entry.encounterRolls && <p className="quiet">
        {entry.encounterRolls.distance && t('Distância', 'Distance') + ' · ' + entry.encounterRolls.distance.join(' + ')}
        {entry.encounterRolls.distance && entry.encounterRolls.reaction && ' / '}
        {entry.encounterRolls.reaction && t('Reação', 'Reaction') + ' · ' + entry.encounterRolls.reaction.join(' + ')}</p>}
      {view !== 'story' && entry.reminder && <p>{t(...entry.reminder)}</p>}
      {view !== 'story' && entry.luckReroll && <p className="quiet">d{entry.luckReroll.sides} · {entry.luckReroll.before} → {entry.luckReroll.after}</p>}
      {view !== 'story' && entry.redSearch?.length && <ul>
        {entry.redSearch.map(draw => <li key={draw.site}>
          {draw.site.slice(4).replace('-', ':')} · d10 {draw.face}{draw.face <= 3 && ' · ' + t('Rastros encontrados', 'Tracks found')}
        </li>)}
      </ul>}
      {view !== 'story' && entry.wood && <ul>
        {entry.wood.yield && <li>{t('Quantidade', 'Quantity')} · d6 {entry.wood.yield}</li>}
        {entry.wood.damage && <li>{t('Dano', 'Damage')} · d6 {entry.wood.damage}</li>}
        {entry.wood.saves?.map(save => <li key={save.actor}>
          {heroes.find(hero => hero.id === save.actor)?.name ?? save.actor} · d20 {save.d20} · {checkPassed(save) ? t('Êxito', 'Success') : t('Fracasso', 'Failure')}
        </li>)}
      </ul>}
      {view !== 'story' && (entry.face !== undefined || entry.faces || entry.expeditionRolls?.length || entry.check || entry.result !== undefined || entry.outcome || entry.warband?.names?.length || entry.warband?.followers.length) && <p className="quiet">
        {[(entry.id === 'dungeonContractSpoils' || entry.id === 'iceTrollSpoils' || entry.id === 'ulrokSpoils' || entry.id === 'stonesSpoils' || entry.id === 'tunnelCamp') && entry.face !== undefined ? 'd10 · ' + entry.face
          : entry.id === 'herbOffer' && entry.expeditionRolls?.length ? 'd10 · ' + entry.expeditionRolls[0] + ' / d6 · ' + entry.expeditionRolls.slice(1).join(' → ')
          : entry.id === 'forage' && entry.face !== undefined ? (entry.check && checkPassed(entry.check) ? 'd6 · ' : 'd10 · ') + entry.face
          : entry.expeditionRolls?.length ? 'd6 · ' + entry.expeditionRolls.join(' → ')
          : entry.face !== undefined && (entry.countdown ? 'Cd' + entry.countdown : 'd' + (entry.rewardDie ?? entry.lootDie ?? 6)) + ' · ' + entry.face,
          entry.warband?.followers.length && 'd10 · ' + entry.warband.followers.join(', '),
          entry.warband?.names?.length && t('Nomeado', 'Named enemy') + ' · d' + (entry.warband.nameSides ?? 6) + ' · ' + entry.warband.names.join(', '),
          entry.mawRolls?.length ? 'd10 · ' + entry.mawRolls.join(', ') : entry.chamberRolls?.length ? 'd10 · ' + entry.chamberRolls.join(', ') : entry.percentile !== undefined ? 'd100 · ' + entry.percentile : entry.faces && (entry.settlementDice ? 'd' + entry.settlementDice : entry.faces.length + (entry.lootDie ? 'd' + entry.lootDie : entry.id === 'dungeonContractSpoils' || entry.id === 'iceTrollSpoils' || entry.id === 'ulrokSpoils' || entry.id === 'stonesSpoils' || entry.id === 'justiceOffer' ? 'd10' : 'd6')) + ' · ' + entry.faces.join(' + ') + (entry.code !== undefined ? ' → ' + entry.code : ''), entry.check ? (entry.check.kind === 'sneak' ? t('Furtividade', 'Sneak') : (entry.check.kind === 'lockpick' || entry.check.kind === 'disarm') ? t('Acuidade', 'Finesse') : entry.check.kind === 'fugitiveDetect' ? t('Detecção', 'Detect') : (entry.check.kind === 'survival' || entry.check.kind === 'ulrokTracks' || entry.check.kind === 'hunting' || entry.check.kind === 'foraging' || entry.check.kind === 'dungeonRest') ? t('Sobrevivência', 'Survival') : t('Teste', 'Check'))
            + ' · ' + (entry.check.adjustment ? entry.check.d20 + (entry.check.adjustment < 0 ? ' − ' : ' + ') + Math.abs(entry.check.adjustment) + ' = ' : '') + checkTotal(entry.check)
            : entry.result !== undefined && t('Teste', 'Check') + ' · ' + entry.result,
          entry.outcome && t(...outcomeLabels[entry.outcome])].filter(Boolean).join(' / ')}
      </p>}
      {view !== 'story' && entry.id && <p className="solo-journal-rule quiet">
        {!!entry.elapsed && <>{t('Tempo', 'Time')} +{entry.elapsed % 60 === 0 ? entry.elapsed / 60 + ' h' : entry.elapsed + ' min'} · </>}
        {procedures[entry.id].source}
      </p>}
      </li>)}</ol>
      </section>)}
    </section>)}
  </section>
}

export function downloadJson(content: string, name: string) {
  const url = URL.createObjectURL(new Blob([content], { type: 'application/json' }))
  const link = document.createElement('a')
  link.download = name
  link.href = url
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export function heroDownload(library: Library, id: string) {
  const file = library.heroes.find(hero => hero.id === id)
  if (file) downloadJson(file.content, 'vagabond-personagem.json')
}

