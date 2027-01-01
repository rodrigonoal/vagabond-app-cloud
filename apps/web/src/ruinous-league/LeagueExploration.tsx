import { LeagueLayHands } from './LeagueLayHands'
import { gmFormHero, gmHeroForm } from '@vagabond/domain/gm-druid'
import { projectPotionForms } from './spell-form'
import type { GmMovementMode } from '@vagabond/domain/gm-table'
import { leagueParticipantMovement, squeezing } from './enemy-antimagic'
import { LeagueMovement } from './LeagueMovement'
import { TravelSpellbook } from './LeagueSpellbook'
import { TravelProvision } from './LeagueProvision'
import { LeagueAlchemy } from './LeagueAlchemy'
import { prepareAlchemy } from './alchemy'
import { leagueScenery } from './league-diorama'
import { leagueRoomLabels } from './room-language'
import { PartyTransfer } from './PartyTransfer'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { leagueDoorCanReach } from './doors'
import Button from '@mui/material/Button'
import { gmFootprintCells, gmFootprintsOverlap } from '@vagabond/domain/gm-grid'
import type { GmPoint } from '@vagabond/domain/gm-grid'
import type { GmToken } from '@vagabond/domain/gm-table'
import { LeagueMap } from './LeagueMap'
import { PlayDialog } from '../sheet/PlayDialog'
import { approachDoor, openAndReequip } from './passage-actions'
import { displayName, useLanguage, useT } from '../sheet/language'
import { DoorControls } from './LeagueCombat'
import type { LeagueBattleCommand } from './combat-round'
import { explorationClockLimit } from './exploration-clock'
import { LeagueExplorationClocks } from './LeagueExplorationClocks'
import { LeagueDoorImpact, LeagueExplorationEncounter } from './LeagueExplorationEncounter'
import { ContainerSearch, LeagueContainer } from './LeagueContainer'
import { LeagueTrap, LeagueTrapResult } from './LeagueTrap'
import { LeagueTracking } from './LeagueTracking'
import { LeagueHeroSheet } from './LeagueHeroSheet'
import { LeagueFacing } from './LeagueFacing'
import { LeagueImbue } from './LeagueImbue'
import { LeagueExplorationCure } from './LeagueExplorationCure'
import { LeagueRecovery, LeagueRecoveryResult } from './LeagueRecovery'
import { usePartyRecovery } from './recovery-potions'
import { LeagueStranded } from './LeagueStranded'
import { strandedOutcome } from './stranded'
import { LeaguePetrification } from './LeaguePetrification'
import { usePartyAntitoxin } from './antitoxin'
import { leagueFrontier } from './exploration-rooms'
import { LeagueMerchant } from './LeagueMerchant'
import { leagueCombatHero } from './combat-hero'
import { explorationBreatherOptions } from './exploration-breather'
import { explorationCellIndex, revealedExplorationCells } from './exploration-visibility'
import { clueSearch, searchArea, searchAreaAnchors } from './exploration-search'
import { containerLockBoard, explorationContainer } from './exploration-containers'
import { explorationMerchant } from './exploration-merchants'
import { advanceExploration, explorationBoard, explorationDoorAttacks, isLeagueExteriorDoor, leagueExploreMoves, leaguePassage, returnFromDungeonDefeat } from './exploration'
import type { Exploration, ExplorationCommand } from './exploration'
import type { PartySave } from './party-save'
import { LeaguePartyRoster } from './LeaguePartyRoster'
import { collapseRisk, PassageList, PassagePreview } from './LeaguePassage'
import { LeagueKnock } from './LeagueKnock'


export default function LeagueExploration({ exploration, party, save }: {
  exploration: Exploration; party: PartySave; save: (party: PartySave) => boolean
}) {
  const t = useT()
  const language = useLanguage()
  const actions = useRef<HTMLDivElement>(null)
  const [crossTrap, setCrossTrap] = useState<Extract<ExplorationCommand, { kind: 'explore-move' }>>()
  const [risk, setRisk] = useState<ExplorationCommand>()
  // A double tap on Cross must not immediately take the party back through the same door.
  const [arriving, setArriving] = useState(true)
  useEffect(() => {
    const timer = window.setTimeout(() => setArriving(false), 350)
    return () => clearTimeout(timer)
  }, [])
  const [reequipped, setReequipped] = useState<{ door: number; hero: number; weapon: string }>()
  const [blockedGate, setBlockedGate] = useState<number>()
  const [navigator, setNavigator] = useState<number>()
  const [behind, setBehind] = useState<{ door: number; room: number; point: GmPoint }>()
  const [selected, setSelected] = useState<number>()
  const [breatherHeroes, setBreatherHeroes] = useState<number[]>()
  const [water, setWater] = useState(false)
  const [search, setSearch] = useState<GmPoint>()
  const [missedSearch, setMissedSearch] = useState(false)
  const [heroSheetOpen, setHeroSheetOpen] = useState(false)
  const [doorWeapon, setDoorWeapon] = useState<string>()
  const chooseNavigator = (id: number) => {
    setReequipped(undefined)
    if (container?.opened && !container.coins && !container.items.length && !container.unresolved?.length) setSelected(undefined)
    setNavigator(id)
    setSearch(undefined)
    setDoorWeapon(undefined)
  }
  const current = explorationBoard(exploration, party.heroes)
  const board = { ...current, encounter: projectPotionForms(current.encounter, party.heroes, true) }
  const revealed = revealedExplorationCells(exploration, board.encounter, party.heroes)
  const isRevealed = (point: { x: number; y: number }) => !revealed || revealed.has(explorationCellIndex(board.encounter.columns, point))
  const encounter = leagueRoomLabels({ ...board.encounter, tokens: board.encounter.tokens.flatMap((token): GmToken[] => {
    if (token.enemyId !== undefined && board.encounter.enemies.some(({ id, hp }) => id === token.enemyId && hp === 0)) return []
    if (token.heroId === undefined && !gmFootprintCells(token).some(isRevealed)) return []
    if (token.publication?.visible !== false) {
      const loot = explorationContainer(party, token.id)
      if (!loot || token.door) return [leagueScenery(token)]
      return [{
        ...token,
        scenery: token.scenery ?? (loot.recovery ? undefined : 'chest'),
        name: token.name || (loot.shed ? t('Equipamento no chão', 'Dropped gear') : loot.recovery ? t('Armas arremessadas', 'Thrown weapons') : t('Esconderijo', 'Cache')),
      }]
    }
    if (!token.door || token.terrain !== 'wall' || !exploration.searchables?.some(({ room, token: id }) =>
      room === exploration.current && id === token.id)) return []
    const { id, x, y, width, height, footprint } = token
    return [{ id, x, y, width, height, footprint, name: t('Parede', 'Wall'), kind: 'object', symbol: 'wall', color: 'ink', terrain: 'wall' }]
  }) }, language === 'en')
  // Keep the pickup receipt mounted after taking the last weapon, but remove its map target.
  const depleted = (id: number) => exploration.containers?.some((item) =>
    item.room === exploration.current && item.token === id && item.recovery && !item.items.length)
  const trigger = exploration.trap?.floor && encounter.tokens.find(token => token.id === exploration.trap?.token)
  const spent = new Set(exploration.floorTraps?.filter(trap => trap.spent && trap.room === exploration.current).map(trap => trap.token))
  const map = { ...encounter, tokens: encounter.tokens.filter(token =>
    token !== trigger && !spent.has(token.id) && !depleted(token.id)).map(token => {
    const cache = token.scenery === 'chest' && explorationContainer(party, token.id)
    return cache && cache.opened && !cache.coins && !cache.items.length && !cache.unresolved?.length
      ? { ...token, name: t('Vazio', 'Empty') } : token
  }) }
  const concealedCells = revealed && Array.from({ length: encounter.rows * encounter.columns }, (_, cell) =>
    ({ x: cell % encounter.columns, y: Math.floor(cell / encounter.columns) })).filter((point) => !isRevealed(point))
  const heroes = party.heroes.map(hero => gmFormHero(leagueCombatHero(hero), gmHeroForm(board.encounter, hero.id)))
  const pendingHero = exploration.check?.hero ?? exploration.trap?.hero ?? exploration.tracking?.hero ?? exploration.pickpocket?.hero ?? exploration.knock?.hero
  // A fresh decision begins at the top of the action pane, leaving the camera untouched.
  useLayoutEffect(() => {
    setMissedSearch(false)
    if (actions.current) actions.current.scrollTop = 0
    if (pendingHero !== undefined) {
      const button = actions.current?.querySelector<HTMLElement>('[data-league-response]:not(:disabled)')
        ?? actions.current?.querySelector<HTMLElement>('button:not(:disabled)')
      button?.focus({ preventScroll: true })
    }
  }, [selected, pendingHero, navigator, search, exploration.current, exploration.knock?.check])
  const explorers = heroes.filter(({ id, hp }) => !!hp && !party.heroes.find(hero => hero.id === id)?.stoneCurse)
  const active = pendingHero !== undefined ? heroes.find(hero => hero.id === pendingHero && !!hero.hp)
    : explorers.find(hero => hero.id === navigator) ?? explorers[0]
  const member = party.heroes.find(({ id }) => id === active?.id)
  const openHeroSheet = member ? () => setHeroSheetOpen(true) : undefined
  const treated = active && pendingHero === undefined ? usePartyAntitoxin(party, active.id) : undefined
  const marker = active && encounter.tokens.find(({ heroId }) => heroId === active.id)
  const [routeMode, setRouteMode] = useState<{ hero: number; mode: GmMovementMode }>()
  const travel = marker && active && leagueParticipantMovement(board.encounter, { ...marker, movement: undefined }, active)
  const mode = routeMode && routeMode.hero === active?.id && travel?.modes.includes(routeMode.mode) && !travel.prone
    ? routeMode.mode : travel?.movementMode ?? 'walk'
  // The potion dialog can disappear along with the last bottle while
  // the player is scrolled down to inventory. Surface new travel modes.
  const modeKey = travel?.modes.join()
  useLayoutEffect(() => {
    if (actions.current) actions.current.scrollTop = 0
  }, [modeKey])
  const moves = active ? leagueExploreMoves(exploration, party.heroes, active.id, undefined, false, mode) : []
  const lastSegment = !exploration.conclusion && exploration.progress === explorationClockLimit - 1
  const knownTrap = exploration.floorTraps?.some(trap => trap.room === exploration.current && !trap.spent
    && encounter.tokens.some(token => token.id === trap.token && token.publication?.visible !== false))
  const detours = active && knownTrap ? leagueExploreMoves(exploration, party.heroes, active.id, undefined, true, mode) : moves
  const includesPoint = (options: typeof moves, point: GmPoint) => options.some(({ x, y }) => x === point.x && y === point.y)
  const anchors = active ? searchAreaAnchors(party, active.id) : []
  const searchAnchor = search && anchors.find(({ x, y }) => x === search.x && y === search.y)
  const suspicious = exploration.floorTraps?.filter(({ room, spent }) => room === exploration.current && !spent)
    .map(({ token }) => board.encounter.tokens.find((marker) => marker.id === token))
    .find((marker) => marker?.publication?.visible === false && isRevealed(marker))
  const clue = suspicious && {
    x: Math.min(suspicious.x - suspicious.x % 2, encounter.columns - 2),
    y: Math.min(suspicious.y - suspicious.y % 2, encounter.rows - 2),
  }
  const marked = clue && searchArea(clue).filter(isRevealed)
  const investigation = marked && clueSearch(anchors, marked)
  const coverage = searchAnchor && marked && clueSearch([searchAnchor], marked)
  const pendingContainer = (exploration.trap?.floor ? undefined : exploration.trap?.token)
    ?? (exploration.check?.container ? exploration.check.door : undefined) ?? exploration.pickpocket?.token
  const object = encounter.tokens.find(({ id }) => id === (pendingContainer ?? exploration.knock?.door ?? selected))
  const container = object && explorationContainer(party, object.id)
  const merchant = object && explorationMerchant(party, object.id)
  const finds = encounter.tokens.filter(({ id }) => {
    const stored = explorationContainer(party, id)
    return id !== merchant?.token && !!explorationMerchant(party, id) || !!stored && !depleted(id) && (!stored.opened || !!stored.coins || !!stored.items.length || !!stored.unresolved?.length)
  }).sort((a, b) => a.y - b.y || a.x - b.x)
  const disarming = exploration.check?.disarm
  const disarmAvailable = container?.searched && container.trap?.disarm === 'lockpick'
  const gate = object?.door ? object
    : object || !marker ? undefined : encounter.tokens.find((token) => token.door === 'open' && (gmFootprintsOverlap(marker, token)
      || (token.x === 0 || token.y === 0 || token.x === encounter.columns - 1 || token.y === encounter.rows - 1)
        && leagueDoorCanReach(encounter, marker, token)))
  const destination = gate ?? (merchant || container && (!container.opened || container.items.length || container.coins) ? object : undefined)
  const approach = destination && marker && pendingHero === undefined && !search
    ? approachDoor(board.encounter, marker, destination, detours)
      ?? (knownTrap ? approachDoor(board.encounter, marker, destination, moves) : undefined) : undefined
  const swap = gate?.door === 'closed' && member && !approach && !search && pendingHero === undefined
    ? openAndReequip(party, member, gate.id) : undefined
  const doorAttacks = active && gate && pendingHero === undefined ? explorationDoorAttacks(board, active.id, gate.id) : []
  const doorAttack = doorAttacks.find(({ id }) => id === doorWeapon)
    ?? doorAttacks.find(({ id }) => id !== 'unarmed') ?? doorAttacks[0]
  const submit = (command: ExplorationCommand, confirmed = false) => {
    if (command.kind === 'explore-move' && !command.mode) command = { ...command, mode }
    if (command.kind === 'explore-move' && knownTrap && command.avoidKnownTraps === undefined) {
      if (!includesPoint(moves, command.point)) return false
      if (!includesPoint(detours, command.point)) {
        setCrossTrap({ ...command, avoidKnownTraps: false })
        return true
      }
      command = { ...command, avoidKnownTraps: true }
    }
    if (!confirmed && collapseRisk(exploration, command)) {
      if (!advanceExploration(party, command)) return false
      setRisk(command)
      return command.kind === 'explore-move'
    }
    const updated = advanceExploration(party, command)
    if (!updated && command.kind === 'travel-room') setBlockedGate(command.door)
    if (!updated || !save(updated)) return false
    setBlockedGate(undefined)
    setBehind(undefined)
    setReequipped(undefined)
    if (command.kind === 'travel-room' || command.kind !== 'hand-change' && selected && depleted(selected)) setSelected(undefined)
    if (search) setSearch(undefined)
    if (exploration.trap?.floor && command.kind === 'trap-resolve') setNavigator(exploration.trap.hero)
    if (exploration.knock) {
      setSelected(exploration.knock.door)
      setNavigator(exploration.knock.hero)
    }
    if (pendingContainer !== undefined) {
      setSelected(pendingContainer)
      setNavigator(pendingHero)
    }
    return true
  }
  const approachButton = approach && active && <Button variant="contained" onClick={() =>
    submit({ kind: 'explore-move', hero: active.id, point: { x: approach.x, y: approach.y } })}>
    {t('Aproximar', 'Approach')} · {approach.x + 1}, {approach.y + 1} · {t('1 Cena', '1 Scene')}
    {!exploration.conclusion && t(' · +1 segmento', ' · +1 segment')}
    {knownTrap && (includesPoint(detours, approach) ? t(' · Evita armadilhas visíveis', ' · Avoids visible traps')
      : t(' · Cruza armadilha', ' · Crosses trap'))}
  </Button>
  const containerCost = (disarm: boolean) => <small>
    {t('1 Cena', '1 Scene')}{!exploration.conclusion && t(' · +1 segmento', ' · +1 segment')}
    {disarm && t(' · Falha ativa armadilha', ' · Failure triggers trap')}
  </small>
  const submitContainerCheck = (command: LeagueBattleCommand, disarm?: true) => {
    if (command.kind === 'door-pick') return submit({ kind: 'container-pick', hero: command.hero, token: command.door, disarm })
    if (command.kind === 'door-roll' || command.kind === 'door-accept' || command.kind === 'door-cancel') return submit(command)
    return false
  }
  const exterior = !!gate && isLeagueExteriorDoor(exploration, gate.id)
  const crossing = active && gate && (exterior || leaguePassage(exploration, gate.id) || leagueFrontier(exploration, gate.id))
    && { kind: 'travel-room', hero: active.id, door: gate.id } as const
  const atGate = gate && marker && leagueDoorCanReach(board.encounter, marker, gate)
  const breather = breatherHeroes && explorationBreatherOptions(party)
  const takingBreather = breather?.participants.filter(({ id }) => breatherHeroes?.includes(id)).map(({ id }) => id) ?? []
  const landingOnTrap = crossTrap?.mode === 'fly' || crossTrap?.mode === 'glide'
  const freshSearch = exploration.lastSearch?.scene === exploration.scenes && pendingHero === undefined && !search && !object
  const searchReceipt = exploration.lastSearch && <p className={freshSearch ? 'league-receipt' : 'quiet'} role="status">
    {!freshSearch && t('Última busca · ', 'Last search · ')}{exploration.lastSearch.discoveries || exploration.lastSearch.traps
    ? [
      !!exploration.lastSearch.discoveries && t(`Elementos descobertos · ${exploration.lastSearch.discoveries}`,
        `Features discovered · ${exploration.lastSearch.discoveries}`),
      !!exploration.lastSearch.traps && t(`Armadilhas encontradas · ${exploration.lastSearch.traps}`,
        `Traps found · ${exploration.lastSearch.traps}`),
    ].filter(Boolean).join(' · ')
    : t('A busca não encontrou nada novo.', 'The search found nothing new.')}</p>
  const roomOptions = <>
    {clue && !search && !exploration.trap && <section className="league-combat-controls league-decision" aria-label={t('Pista no piso', 'Clue on the floor')}>
      <p>{t('Algo parece fora do lugar no piso marcado.', 'Something looks out of place on the marked floor.')}</p>
      {investigation && marked ? <>
        <Button variant="outlined" disabled={pendingHero !== undefined}
          onClick={() => setSearch(investigation.point)}>{t('Investigar pista', 'Investigate clue')}</Button>
        {investigation.count < marked.length && <small>{t(
          `Daqui, a busca cobre ${investigation.count} de ${marked.length} quadrados marcados. Confira a área antes de confirmar.`,
          `From here, search covers ${investigation.count} of ${marked.length} marked squares. Check the area before confirming.`)}</small>}
      </> : <p>{t('Aproxime-se pela borda. Pisar na marca pode ativar uma armadilha.',
        'Approach from the edge. Stepping on the mark can trigger a trap.')}</p>}
    </section>}
    {!!finds.length && <section className="league-combat-controls" aria-label={t('Achados da sala', 'Room finds')}>
      <div className="league-party-actions">{finds.map(({ id, name, x, y }) => <Button key={id} variant="outlined" size="small"
        aria-pressed={selected === id} disabled={pendingHero !== undefined} onClick={() => { setSearch(undefined); setSelected(id) }}>{name}
          {finds.some(other => other.name === name && other.id !== id) && ` · ${x + 1}, ${y + 1}`}
        </Button>)}</div>
    </section>}
    {exploration.respiteRooms?.includes(exploration.current) && <p role="status">{t('Sala de Pausa', 'Respite room')}</p>}
    {pendingHero === undefined && !search && <PassageList room={exploration} expedition={party.expedition}
      doors={encounter.tokens.filter((token) => !!token.door)} selected={object?.door ? gate?.id : undefined} choose={id => {
        if (actions.current) actions.current.scrollTop = 0
        setSelected(id)
      }} />}
  </>
  const breatherTitle = t('Pausa', 'Breather')
  return <>
    <header className="league-expedition-bar">
      <div className="league-room-line">
        <h2 id="league-exploration-heading">{encounter.name || t(`Área ${encounter.id}`, `Area ${encounter.id}`)}</h2>
        <p className="league-combat-phase" role="status">{t(`Cenas de exploração · ${exploration.scenes}`, `Exploration Scenes · ${exploration.scenes}`)}</p>
        <Button className="league-breather" variant="outlined" aria-haspopup="dialog" disabled={pendingHero !== undefined || !active} onClick={() => {
          setWater(false)
          const { participants } = explorationBreatherOptions(party)
          const recovering = participants.filter(({ hp, mana, luck }) => hp || mana || luck).map(({ id }) => id)
          setBreatherHeroes(recovering.length ? recovering : participants.filter(({ id }) => id === active?.id).map(({ id }) => id))
        }}>{breatherTitle}</Button>
        <LeagueExplorationClocks progress={exploration.progress} stabilized={!!exploration.conclusion} />
      </div>
      <LeaguePartyRoster encounter={encounter} members={party.heroes} heroes={heroes} selected={active?.id} locked={pendingHero !== undefined}
        select={chooseNavigator} />
    </header>
      <LeagueMap aimAtCell={!!search} merchants={exploration.merchants} encounter={map} heroes={heroes} outdoors={!!exploration.outside}
        selected={marker?.id}
        movementHint={pendingHero === undefined && !search && moves.length > 0 &&
          <span className="league-move-cost" data-urgent={lastSegment}>
            {lastSegment ? t('Mover · 1 Cena · +1 segmento · Desaba!', 'Move · 1 Scene · +1 segment · Collapse!')
              : <>{t('Mover · 1 Cena (10 min)', 'Move · 1 Scene (10 min)')}
                {!exploration.conclusion && t(' · +1 segmento', ' · +1 segment')}</>}
          </span>}
        movementCells={search || exploration.tracking ? undefined : moves}
        rangeTargets={object && new Set([object.id])}
        highlights={searchAnchor ? searchArea(searchAnchor).map((point) => ({ ...point, tone: 'search' }))
          : trigger ? gmFootprintCells(trigger).map(point => ({ ...point, tone: 'trap-clue' as const }))
          : [...(marked?.map((point) => ({ ...point, tone: 'trap-clue' as const })) ?? []),
            ...(approach ? [{ x: approach.x, y: approach.y, tone: 'reachable' as const }] : [])]}
        concealedCells={concealedCells}
        onPreviewCell={(point, token, arch) => {
          setBehind(undefined)
          if (arch && pendingHero === undefined && !search) {
            setSelected(arch.id)
            if (isRevealed(point)) setBehind({ door: arch.id, room: exploration.current, point })
            return true
          }
          if (pendingHero !== undefined || !isRevealed(point)) return true
          if (search) {
            const anchor = anchors.find(({ x, y }) => point.x === x && point.y === y)
            setMissedSearch(!anchor)
            if (anchor) setSearch(anchor)
            return true
          }
          if (token?.door || token && (explorationContainer(party, token.id) || explorationMerchant(party, token.id))) {
            setSelected(token.id)
            return true
          }
          if (token?.heroId !== undefined) {
            // Tapping the current figure returns to its square, including a door underfoot.
            if (token.heroId === active?.id) setSelected(undefined)
            chooseNavigator(token.heroId)
            return true
          }
          return !!active && submit({ kind: 'explore-move', hero: active.id, point })
        }} />
      <div className="league-combat-side" ref={actions}>
        {strandedOutcome(party) ? <LeagueStranded party={party} save={save} /> : <>
        {freshSearch && searchReceipt}
        {pendingHero === undefined && !search && <LeaguePetrification party={party} submit={command => submit(command)} />}
        {exploration.tracking && <LeagueTracking party={party} hero={active?.id} submit={submit} />}
          {search && <section className="league-combat-controls" aria-label={t('Área de busca', 'Search area')}>
            <label className="field">{t('Canto superior esquerdo', 'Upper-left corner')}
              <select value={searchAnchor ? `${searchAnchor.x},${searchAnchor.y}` : ''} onChange={(event) => {
                const anchor = anchors.find(({ x, y }) => `${x},${y}` === event.target.value)
                setMissedSearch(!anchor)
                if (anchor) setSearch(anchor)
              }}>
                {anchors.map(({ x, y }) => <option key={`${x},${y}`} value={`${x},${y}`}>{x + 1}, {y + 1}</option>)}
              </select>
            </label>
            <small role="status">{missedSearch
              ? t('Fora de alcance ou de vista. A área marcada continua selecionada.',
                'Out of reach or sight. The highlighted area is still selected.')
              : t('Toque no canto superior esquerdo da região no mapa ou escolha a coordenada.', 'Tap the upper-left corner on the map or choose its coordinates.')}</small>
            {marked && <p>{t(`Piso marcado na busca: ${coverage?.count ?? 0}/${marked.length} quadrados.`,
              `Marked floor in search: ${coverage?.count ?? 0}/${marked.length} squares.`)}</p>}
            {!exploration.conclusion && <small>{t('Busca · +1 segmento', 'Search · +1 segment')}</small>}
            <Button variant="contained" disabled={!active || !searchAnchor} onClick={() => {
              if (active && searchAnchor) submit({ kind: 'search-area', hero: active.id, point: searchAnchor })
            }}>{t('Confirmar busca · 1 Cena', 'Confirm search · 1 Scene')}</Button>
            <Button onClick={() => setSearch(undefined)}>{t('Cancelar', 'Cancel')}</Button>
          </section>}
        {!exploration.tracking && !search && <>
          {!gate && approachButton && <section className="league-combat-controls league-decision">
            {!merchant && <h3>{object?.name} · {member?.choices.name}</h3>}
            {approachButton}
          </section>}
          {merchant && object && active && (pendingHero === undefined || exploration.pickpocket) && <LeagueMerchant key={exploration.current + '-' + object.id} merchant={merchant} name={object.name}
            party={party} active={active.id} submit={submit} inspect={openHeroSheet} />}
          {container && !exploration.trap && !exploration.check && active && <ContainerSearch party={party} container={container} hero={active.id} submit={submit} />}
          {container && object && !exploration.trap && disarmAvailable && (!exploration.check || disarming) &&
            <DoorControls battle={containerLockBoard(board, container)} hero={active?.id} openHeroSheet={openHeroSheet}
              selected={{ ...object, door: 'locked' }} mode="walk" canStep={false} exploring container="disarm" preview={containerCost(true)}
              submit={(command) => submitContainerCheck(command, true)} />}
          {container?.locked && object && !exploration.trap && !disarming &&
            <DoorControls battle={containerLockBoard(board, container)} hero={active?.id} openHeroSheet={openHeroSheet}
              selected={{ ...object, door: 'locked' }} mode="walk" canStep={false} exploring container="lock" preview={containerCost(false)} submit={submitContainerCheck} />}
          {container?.lastLock && !pendingContainer && <p className="quiet" role="status">{container.lastLock === 'broken-pick'
            ? t('A gazua quebrou e a tentativa fez barulho.', 'The lockpick broke and the attempt made noise.')
            : t('A fechadura resistiu e a tentativa fez barulho.', 'The lock held and the attempt made noise.')}</p>}
          {exploration.trap && <LeagueTrap party={party} submit={submit} />}
          {(!object || object.id === exploration.lastTrap?.token) && !exploration.trap && <LeagueTrapResult receipt={exploration.lastTrap}
            name={heroes.find(hero => hero.id === exploration.lastTrap?.hero)?.name} />}
          {!active && party.heroes.some(({ dungeonDeathDawn }) => dungeonDeathDawn !== undefined) &&
            <Button variant="contained" onClick={() => {
              const restored = returnFromDungeonDefeat(party)
              if (restored) save(restored)
            }}>{t('Avançar até o amanhecer', 'Advance to dawn')}</Button>}
          {container && !container.locked && !exploration.trap && !disarming && object && active && <LeagueContainer key={object.id + '-' + active.id} chooseHero={chooseNavigator}
            equip={change => submit({ kind: 'hand-change', ...change })} party={party} container={container} marker={object}
            hero={active.id} submit={submit} openHeroSheet={openHeroSheet} />}
          {(exploration.lastDoor?.noise || exploration.lastDoor?.quiet) && pendingHero === undefined && gate?.id === exploration.lastDoor.door &&
            <LeagueDoorImpact door={exploration.lastDoor} hp={gate.doorDurability?.hp} roll={exploration.lastEncounterRoll} />}
          {marker && pendingHero === undefined && squeezing(board.encounter, marker) && <p className="warning">{t(
            'Passagem estreita · A Fera se espreme em terreno difícil durante a exploração.',
            'Tight passage · The Beast squeezes through Difficult Terrain during exploration.')}</p>}
          {active && travel && pendingHero === undefined && <LeagueMovement rules={travel} mode={mode} exploring
            choose={mode => setRouteMode({ hero: active.id, mode })} />}
          {!object && !exploration.trap && roomOptions}
          {!exploration.trap && !exploration.knock && <DoorControls battle={board} selected={gate} hero={active?.id} mode="walk" exploring openHeroSheet={openHeroSheet}
            preview={gate && <>
              {reequipped?.door === gate.id && reequipped.hero === active?.id && <strong role="status">
                {t('Porta aberta · Em mãos', 'Door opened · In hand')} · {reequipped.weapon}
              </strong>}
              {blockedGate === gate.id && <p role="alert">{t('O grupo não conseguiu atravessar. Nenhuma Cena foi gasta.',
                'The party could not cross. No Scene was spent.')}</p>}
              <PassagePreview room={exploration} door={gate} approaching={!!approach} />
            </>}
            approach={approachButton}
            openWithSwap={swap && active && gate && <Button variant="contained" onClick={() => {
              if (save(swap.party)) setReequipped({ door: gate.id, hero: active.id, weapon: displayName(language, swap.weapon) })
            }}>
              {t('Abrir e reequipar', 'Open and re-equip')} · {displayName(language, swap.weapon)} · {t('Grátis', 'Free')}
            </Button>}
            canStep={!!gate && moves.some(({ x, y }) => x === gate.x && y === gate.y)}
            breakDoor={active && gate && doorAttack && <>
              {doorAttacks.length > 1 && <label className="field">{t('Arma para arrombar', 'Weapon to break the door')}
                <select value={doorAttack.id} onChange={(event) => setDoorWeapon(event.target.value)}>
                  {doorAttacks.map(({ id, names, damage }) => <option key={id} value={id}>
                    {names[language === 'en' ? 1 : 0]} · {damage}
                  </option>)}
                </select>
              </label>}
              <Button variant="outlined" onClick={() => submit({ kind: 'door-break', hero: active.id, door: gate.id, weapon: doorAttack.id })}>
                {t('Arrombar porta · 1 Cena', 'Break door · 1 Scene')}
              </Button>
            </>}
            travel={crossing ? { exterior, secondary: !object && !exterior && encounter.tokens.some(token => token.door && token.id !== gate?.id), ready: !arriving && !!atGate, cross: () => { submit(crossing) } } : undefined}
            submit={(command) => {
              if (command.kind === 'move') return submit({ kind: 'explore-move', hero: command.hero, point: command.point })
              if (command.kind === 'door-open' || command.kind === 'door-pick' || command.kind === 'door-roll'
                || command.kind === 'door-accept' || command.kind === 'door-cancel') return submit(command)
              return false
            }} />}
          {active && behind && behind.room === exploration.current && gate?.id === behind.door && pendingHero === undefined &&
            includesPoint(moves, behind.point) && <Button onClick={() => submit({ kind: 'explore-move', hero: active.id, point: behind.point })}>
              {t('Mover atrás da porta', 'Move behind the door')} · {behind.point.x + 1}, {behind.point.y + 1} · {t('1 Cena', '1 Scene')}
            </Button>}
          {active && gate?.door && (pendingHero === undefined || exploration.knock) && <LeagueKnock party={party} hero={active.id} door={gate.id} submit={submit} />}
          {(exploration.lastDoor?.knock || exploration.lastDoor?.mute) && exploration.lastDoor.result === 'failed' && exploration.lastDoor.door === gate?.id &&
            <p className="quiet" role="status">{t('A fechadura resistiu à magia.', 'The lock resisted the spell.')}</p>}
        </>}
        {pendingHero === undefined && !search && explorers.length > 1 && <label className="field league-explorer">{t('Herói', 'Hero')}
          <select value={active?.id ?? ''} disabled={pendingHero !== undefined}
            onChange={(event) => chooseNavigator(Number(event.target.value))}>
            {explorers.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
          </select>
        </label>}
        {!!concealedCells?.length && <p className="quiet">{t('As áreas sombreadas ainda não foram vistas.', 'Shaded areas have yet to be seen.')}</p>}
        {!exploration.trap && (object || search || exploration.tracking) && roomOptions}
        {!exploration.tracking && <LeagueTracking party={party} hero={active?.id} submit={submit} />}
        {!exploration.tracking && !exploration.trap && <>
          {!search && <Button variant="outlined" disabled={!anchors.length || pendingHero !== undefined} onClick={() =>
            setSearch(anchors.find(({ x, y }) => x === marker?.x && y === marker?.y) ?? anchors[0])}>
            {t('Procurar na área', 'Search area')}</Button>}
          {!freshSearch && searchReceipt}
        </>}
          {object && object.id !== exploration.lastTrap?.token && !exploration.trap && <LeagueTrapResult receipt={exploration.lastTrap}
            name={heroes.find(hero => hero.id === exploration.lastTrap?.hero)?.name} />}
        <div className="league-actor-tools">
          {openHeroSheet && <Button variant="outlined" aria-haspopup="dialog" onClick={openHeroSheet}>
            {t('Ficha do herói', 'Hero sheet')}
          </Button>}
          {member && pendingHero === undefined && <LeagueRecovery encounter={encounter} key={member.id} hero={member} exploring drink={(key, shape) => {
            const next = usePartyRecovery(party, member.id, key, party.recoveryRandom ?? crypto.getRandomValues(new Uint32Array(1))[0], shape)
            return !!next && save(next)
          }} />}
          {active && marker && <LeagueFacing marker={marker} enabled={pendingHero === undefined}
            turn={(direction) => submit({ kind: 'turn', hero: active.id, direction })} />}
        </div>
        {member && pendingHero === undefined && <LeagueLayHands key={'hands-' + member.id} hero={member.id} party={party} encounter={encounter} save={save} />}
        {member && pendingHero === undefined && <TravelSpellbook hero={member} party={party} save={save} />}
        {member && pendingHero === undefined && <TravelProvision key={'provision-' + member.id} hero={member} party={party} save={save} />}
        {member && pendingHero === undefined && <LeagueAlchemy key={'alchemy-' + member.id} hero={member} craft={command => {
          const next = prepareAlchemy(party, command)
          return !!next && save(next)
        }} />}
        {member && pendingHero === undefined && <PartyTransfer key={member.id} party={party} sender={member.id} save={save} />}
        {member && pendingHero === undefined && <LeagueImbue key={`imbue-${member.id}`} hero={member}
          valid={(weapon, spell, steps) => !!advanceExploration(party, { kind: 'imbue-prepare', hero: member.id, weapon, spell, steps })}
          prepare={(weapon, spell, steps) => submit({ kind: 'imbue-prepare', hero: member.id, weapon, spell, steps })} />}
        {member && pendingHero === undefined && <LeagueExplorationCure key={`cure-${member.id}`} caster={member} heroes={party.heroes}
          valid={(command) => !!advanceExploration(party, command)} submit={submit} />}
        {heroSheetOpen && active && member && <LeagueHeroSheet key={`hero-sheet-${active.id}`} member={member} hero={active}
          conclusion={!!exploration.conclusion}
          armor={pendingHero === undefined && !member.choices.tracking?.wildShape ? {
            progress: exploration.progress ?? 0,
            change: armor => {
              const command = { kind: 'armor-change', hero: active.id, armor } as const
              if (collapseRisk(exploration, command)) setHeroSheetOpen(false)
              return submit(command)
            },
          } : undefined}
          read={pendingHero === undefined && !member.choices.tracking?.wildShape ? weapon => {
            const command = { kind: 'read-scroll', hero: active.id, weapon } as const
            if (collapseRisk(exploration, command) && advanceExploration(party, command)) {
              setHeroSheetOpen(false)
              setRisk(command)
              return false
            }
            return submit(command)
          } : undefined}
          close={() => setHeroSheetOpen(false)} change={pendingHero === undefined && !member.choices.tracking?.wildShape
            ? (hand, item) => submit({ kind: 'hand-change', hero: active.id, hand, item }) : undefined} />}
        {active?.conditions.includes('prone') && <Button variant="outlined" disabled={pendingHero !== undefined
          || !advanceExploration(party, { kind: 'explore-stand', hero: active.id })}
          onClick={() => submit({ kind: 'explore-stand', hero: active.id })}>{t('Levantar-se', 'Stand up')}</Button>}
        {treated && <Button variant="outlined" onClick={() => save(treated)}>{t('Beber Antitoxina', 'Drink Antitoxin')}</Button>}
        {party.lastRecovery && <LeagueRecoveryResult receipt={party.lastRecovery}
          name={heroes.find(({ id }) => id === party.lastRecovery?.hero)?.name ?? ''} />}
        {!!party.lastSickness?.hits.length && <p className="quiet" role="status">{t('Dano por enjoo', 'Sickness damage')} · {
          party.lastSickness.hits.map(({ name, damage }) => `${name} −${damage} ${t('PV', 'HP')}`).join(' · ')
        }</p>}
        {!exploration.tracking && <>
          {breatherHeroes && breather && <PlayDialog title={breatherTitle} open onClose={() => setBreatherHeroes(undefined)} footer={<>
            <Button onClick={() => setBreatherHeroes(undefined)}>{t('Cancelar', 'Cancel')}</Button>
            <Button variant="contained" disabled={!water || !takingBreather.length} onClick={() => {
              if (water && submit({ kind: 'breather', heroes: takingBreather })) setBreatherHeroes(undefined)
            }}>{t('Confirmar Pausa', 'Confirm Breather')}</Button>
          </>}>
            <p>{breather.respite ? t('Nesta sala, a primeira Pausa recupera toda a Mana e custa uma Cena sem avançar o relógio.',
              'In this room, the first Breather restores all Mana and takes a Scene without advancing the clock.')
              : t('A Pausa leva uma Cena e avança o relógio em um segmento.', 'A Breather takes a Scene and advances the clock by one segment.')}</p>
            {breather.participants.length > 0 ? <>
              <p>{t('Cada participante consome uma ração. Cada herói pode fazer uma Pausa por Jornada.',
                'Each participant eats one ration. Each Hero can take one Breather per Shift.')}</p>
              <fieldset className="league-foragers">
                <legend>{t('Quem faz a Pausa?', 'Who takes a Breather?')}</legend>
                {breather.participants.map(({ id, name, hp, mana, luck }) => <label key={id} className="check-field">
                  <input type="checkbox" checked={breatherHeroes.includes(id)} onChange={(event) => {
                    const checked = event.target.checked
                    setBreatherHeroes(checked ? [...breatherHeroes, id] : breatherHeroes.filter((hero) => hero !== id))
                  }} />
                  {[name, hp > 0 && `+${hp} ${t('PV', 'HP')}`, mana > 0 && `+${mana} Mana`, luck > 0 && `+${luck} ${t('Sorte', 'Luck')}`,
                    !hp && !mana && !luck && t('Sem recuperação', 'No recovery')]
                    .filter(Boolean).join(' · ')}
                </label>)}
              </fieldset>
              <label className="check-field"><input type="checkbox" checked={water} onChange={(event) => setWater(event.target.checked)} />
                {t('Os participantes têm água para beber.', 'The participants have water to drink.')}</label>
            </> : <p>{t('Nenhum herói pode fazer uma Pausa agora. A Pausa exige uma ração na carga e está disponível uma vez por Jornada.',
              'No Hero can take a Breather now. It requires a carried ration and is available once per Shift.')}</p>}
          </PlayDialog>}
        </>}
        {(exploration.lastEncounterRoll?.result !== 'quiet' || exploration.lastEncounterRoll.noise) && <LeagueExplorationEncounter roll={exploration.lastEncounterRoll} history />}
        </>}
      </div>
      {crossTrap && <PlayDialog title={t('Armadilha no caminho', 'Trap on the path')} open onClose={() => setCrossTrap(undefined)}
        footer={<>
          <Button onClick={() => setCrossTrap(undefined)}>{t('Cancelar', 'Cancel')}</Button>
          <Button color="warning" variant="contained" onClick={() => {
            setCrossTrap(undefined)
            submit(crossTrap)
          }}>{landingOnTrap ? t('Pousar na armadilha', 'Land on the trap') : t('Cruzar a armadilha', 'Cross the trap')}</Button>
        </>}>
        <p>{active?.name} · {t('1 Cena', '1 Scene')}{!exploration.conclusion && t(' · +1 segmento', ' · +1 segment')}</p>
        <p>{landingOnTrap
          ? t('Pousar aqui exige um teste. Escolha outro quadrado para evitar a armadilha.',
            'Landing here requires a check. Choose another square to avoid the trap.')
          : t('Não há desvio em uma Cena. O movimento para na armadilha e exige um teste.',
          'No detour fits in one Scene. Movement stops at the trap for a check.')}</p>
      </PlayDialog>}
      {risk && <PlayDialog title={t('Último segmento', 'Last segment')} open onClose={() => setRisk(undefined)} footer={<>
        <Button onClick={() => setRisk(undefined)}>{t('Cancelar', 'Cancel')}</Button>
        <Button variant="contained" color="error" onClick={() => {
          if (submit(risk, true)) setRisk(undefined)
        }}>{t('Prosseguir e desabar', 'Proceed with collapse')}</Button>
      </>}>
        <p>{t('35/36 · A tentativa gasta 1 Cena e o último segmento. A masmorra desaba e todos os heróis morrem.',
          '35/36 · This attempt costs 1 Scene and the last segment. The dungeon collapses and every Hero dies.')}</p>
        <p>{t('Uma passagem conhecida não avança o relógio.', 'A known crossing does not advance the clock.')}</p>
      </PlayDialog>}
  </>
}
