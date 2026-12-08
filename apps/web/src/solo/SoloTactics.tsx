import { useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { ChevronLeft, Flag, Plus, Sparkles, Swords } from 'lucide-react'
import { gmMovementOverlay } from '@vagabond/domain/gm-path'
import { gmHeroAppearance, gmLimits, linkedToken, newEncounter, placeParticipant, toggleGmActed } from '@vagabond/domain/gm-table'
import type { EncounterEdit, GmEncounter, GmHero, GmLink, GmToken } from '@vagabond/domain/gm-table'
import { gmRules } from '@vagabond/rulebook/gm-rules'
import { addProfileEnemies, GmEnemies } from '../sheet/GmEnemies'
import { GmMap } from '../sheet/GmMap'
import type { GmCellHighlight } from '../sheet/GmMap'
import type { GmPoint } from '@vagabond/domain/gm-grid'
import { combatDestinationCost, movementAllowance, movementRules, movementSpentAction, tokenMovementRules } from './combat-movement'
import type { CombatMovement, CombatDisplacement, Terrain, TravelMode } from './combat-movement'
import { CombatMovementControls } from './CombatMovementControls'
import { GmActedButton } from '../sheet/GmRoster'
import { useT } from '../sheet/language'
import type { HeroAttackActions, HeroLink } from './PlayArea'
import { AttackResolution, AttackSetup } from './SoloHeroAttack'
import { canFight, swiftTurnDue } from './opposition'
import { CastResolution, CastSetup, toggleCastTarget } from './SoloSpellCast'
import { castArea, castEligible, castUsesChoice, newCastDraft, selectedCastTargets, tacticalSpells } from './spell-cast'
import type { CastDraft, TacticalCast } from './spell-cast'
import { breathDrawing } from './dragon-breath'
import type { DragonColor } from './dragon-breath'
import type { AttackCheck, AttackLog } from './hero-attack'
import type { Command, EncounterEnding } from './engine'
import { SoloOpposition } from './SoloOpposition'
import type { CombatEffect, Opposition } from './opposition'
import { placeStartingEnemies } from './tactical-setup'
import '../sheet/gm-desk.css'
import '../sheet/gm.css'

type Props = HeroAttackActions & {
  attack?: AttackCheck; attacks?: AttackLog[]; spellCast?: TacticalCast; nativeTrolls?: boolean; dragonBreath?: DragonColor; enemiesHindered?: boolean; conclusion?: ReactNode; send: (command: Command) => Promise<boolean>
  board?: GmEncounter; movement?: CombatMovement; opposition?: Opposition; members: readonly { id: string; hero?: HeroLink }[]
  suggestion: { profileId: string; name: string; appearing?: string; roster?: readonly { profileId: string; name: string; count: number; armor?: number; morale?: number | null; namedId?: string; weapon?: string; undead?: true }[]
    guest?: { profileId: string; name: string; namedId: string; hp?: number } }
  save: (board: GmEncounter, opposition?: Opposition, effect?: CombatEffect) => Promise<boolean>
  onBack: () => void; onRecord: (ending?: EncounterEnding) => void; onInspectHero: (id: string) => void
}

export default function SoloTactics({ board, movement, opposition, attack, attacks, spellCast, nativeTrolls, dragonBreath, enemiesHindered, conclusion, members, suggestion, save, send, startAttack, finishAttack, startCast, finishCast, onBack, onRecord, onInspectHero }: Props) {
  const t = useT()
  const [count, setCount] = useState(1)
  const [selected, setSelected] = useState<number>()
  const [enemyFocus, setEnemyFocus] = useState<number>()
  const [attackerChoice, chooseAttacker] = useState<number>()
  const [castDraft, setCastDraft] = useState<CastDraft>()
  const [choosingCastPoint, setChoosingCastPoint] = useState(false)
  const [placement, setPlacement] = useState<GmLink>()
  const [mode, setMode] = useState<TravelMode | CombatDisplacement['mode']>('walk')
  const [paint, setPaint] = useState<Terrain | 'clear'>()
  const [movementMessage, setMovementMessage] = useState('')
  const [morale, setMorale] = useState(false)
  const [saving, setSaving] = useState(false)
  const busy = useRef(false)
  const mapSection = useRef<HTMLDivElement>(null)
  const attacker = opposition?.turn?.incoming?.enemy
  const attackerToken = board?.tokens.find(token => attacker !== undefined && token.enemyId === attacker)?.id
  useEffect(() => {
    if (attackerToken !== undefined) { setSelected(attackerToken); setMode('walk') }
  }, [attackerToken])
  const heroes: GmHero[] = members.map(({ hero }, index) => {
    const id = index + 1
    const token = board?.tokens.find(entry => entry.heroId === id)
    return {
      id, name: hero?.name ?? t('Ficha indisponível', 'Unavailable sheet') + ' ' + id,
      ancestry: hero?.ancestry ?? '', heroClass: hero?.heroClass ?? '', notes: '', archived: false,
      hp: hero?.hp ?? null, maxHp: hero?.maxHp ?? null, armor: hero?.armor ?? null, mana: hero?.mana ?? null,
      level: hero?.level ?? null, speed: hero?.speed ?? null,
      saves: hero?.saves ?? { fortitude: null, reflex: null, will: null },
      conditions: hero?.conditionIds ?? [],
      ...gmHeroAppearance(hero?.heroClass, hero?.ancestry), ...(token ? { color: token.color, symbol: token.symbol } : {}),
    }
  })

  const persist = async (next: GmEncounter, state?: Opposition, effect?: CombatEffect): Promise<boolean> => {
    if (busy.current) return false
    busy.current = true
    setSaving(true)
    try { return await save(next, state, effect) }
    finally { busy.current = false; setSaving(false) }
  }
  const commit = async (change: (current: GmEncounter) => GmEncounter): Promise<boolean> => {
    const current = board ?? { ...newEncounter(1, suggestion.name), heroIds: heroes.map(hero => hero.id),
      time: { round: 1, scene: 0, shift: 0 } }
    const next = change(current)
    if (next === current) return false
    return persist(next, opposition)
  }
  const edit: EncounterEdit = change => { void commit(change) }

  if (!board) return <section className="solo-tactical-setup">
    <h3>{t('Preparar o combate', 'Set up combat')}</h3>
    {suggestion.roster ? <ul>{suggestion.roster.map(group => <li key={group.name}>{group.count} × {group.name}</li>)}</ul>
      : <p>{suggestion.name}{suggestion.appearing && ' · ' + t('Quantidade do perfil', 'Number appearing') + ' ' + suggestion.appearing}</p>}
    {suggestion.guest && <p className="quiet">{suggestion.guest.name} · {t('Fora dos turnos de combate', 'Outside combat turns')}</p>}
    <form className="solo-inline" onSubmit={event => {
      event.preventDefault()
      const roster = suggestion.roster ?? [{ profileId: suggestion.profileId, name: suggestion.name, count }]
      void commit(current => {
        const encounter = roster.reduce((board, group) =>
          addProfileEnemies(board, group.profileId, group.name, group.count, 0, group), current)
        const guest = suggestion.guest
        if (!guest) return placeStartingEnemies(encounter)
        const cast = addProfileEnemies(encounter, guest.profileId, guest.name, 1, 0, { namedId: guest.namedId, morale: null })
        return placeStartingEnemies({ ...cast, enemies: cast.enemies.map(enemy => enemy.namedId === guest.namedId
          ? { ...enemy, kind: 'npc', hp: Math.min(enemy.maxHp, guest.hp ?? enemy.hp), color: 'green', symbol: 'person' } : enemy) })
      })
    }}>
      {!suggestion.roster && <label className="field">{t('Quantidade inicial de inimigos', 'Starting enemy count')}
        <input type="number" min={1} max={gmLimits.enemies} value={count} required onChange={event => setCount(Number(event.currentTarget.value))} />
      </label>}
      <button type="submit" className="button solo-primary" disabled={saving}><Swords size={16} aria-hidden="true" />
        {t('Abrir tabuleiro', 'Open tactical board')}</button>
      <button type="button" className="button" onClick={onBack}>{t('Voltar à situação', 'Back to the situation')}</button>
    </form>
  </section>

  const selectToken = (tokenId?: number) => {
    if (spellCast) return
    if (castDraft) {
      if (tokenId !== undefined && castUsesChoice(castDraft.delivery) && board && castEligible(board, castDraft).some(token => token.id === tokenId)) {
        setCastDraft(toggleCastTarget(castDraft, tokenId))
      }
      return
    }
    setMode('walk')
    setMovementMessage('')
    setSelected(tokenId)
    setEnemyFocus(board?.tokens.find(token => token.id === tokenId)?.enemyId)
    setPlacement(undefined)
  }
  const selectEnemy = (id?: number) => {
    setMode('walk')
    setPlacement(undefined)
    setSelected(id === undefined ? undefined : linkedToken(board, { type: 'creature', id })?.id)
    setEnemyFocus(id)
  }
  const activeHero = attackerChoice === undefined ? undefined : members[attackerChoice - 1]?.hero
  const firstTarget = board.enemies.find(enemy => enemy.kind !== 'npc' && enemy.hp > 0 && enemy.armor !== null)
  const round = board.time.round
  const moveFocus = () => {
    if (window.matchMedia('(max-width: 62rem)').matches) mapSection.current?.scrollIntoView({ block: 'start' })
  }
  const selectForMap = (link: GmLink) => {
    setMode('walk')
    setPaint(undefined)
    const token = linkedToken(board, link)
    setSelected(token?.id)
    if (link.type === 'creature') setEnemyFocus(link.id)
    setPlacement(token ? undefined : link)
    moveFocus()
  }
  const pendingToken = placement && (placement.type === 'hero' ? heroes : board.enemies).find(item => item.id === placement.id)
  const marker = board.tokens.find(token => token.id === selected)
  const movingHero = marker?.heroId === undefined ? undefined : members[marker.heroId - 1]?.hero
  const tokenRules = marker && tokenMovementRules(board, marker)
  const asToken = tokenRules ? true : undefined
  const actor = asToken ? marker?.id : movingHero ? marker?.heroId : undefined
  const rules = tokenRules ?? movementRules(movingHero)
  const allowance = actor ? movementAllowance(board, movement, actor, rules, asToken) : undefined
  const swiftOpening = swiftTurnDue(board, opposition)
  const protagonistsTurn = !opposition?.turn && !opposition?.routed && !attack && !spellCast && !swiftOpening
  const smallHeroes = members.flatMap(({ hero }, index) => hero?.small ? [index + 1] : [])
  const travelMode = mode === 'forced' || mode === 'teleport' || mode === 'reposition' ? undefined : mode
  const overlayBudget = travelMode && allowance?.[travelMode] ? travelMode === 'jump' ? rules.speed / 2
    : allowance.remainingFor(travelMode) / (rules.footing === 'prone' || rules.footing === 'prone-dazed' ? 2 : 1) : 0
  const highlights: GmCellHighlight[] = Object.entries(movement?.terrain ?? {}).map(([cell, tone]) => {
    const [x, y] = cell.split(',').map(Number)
    return { x: x!, y: y!, tone: tone === 'wall' ? 'wall' : 'difficult' }
  })
  const castPreview = spellCast?.plan ?? castDraft
  const area = castPreview && castArea(board, castPreview)
  if (castPreview) {
    const eligible = castDraft ? castEligible(board, castDraft) : []
    const targeted = new Set(spellCast ? spellCast.plan.targets.map(target => target.token) : castDraft && selectedCastTargets(board, castDraft).map(target => target.id))
    for (const token of (spellCast ? board.tokens.filter(token => targeted.has(token.id)) : eligible)) {
      for (let x = token.x; x < token.x + (token.width ?? 1); x++) for (let y = token.y; y < token.y + (token.height ?? 1); y++) {
        highlights.push({ x, y, tone: targeted.has(token.id) ? 'spell-target' : 'spell-eligible' })
      }
    }
  }
  if (!paint && marker && protagonistsTurn && !castDraft && board.grid?.mode !== 'hex') {
    for (const cell of gmMovementOverlay(marker, board.columns, board.rows, overlayBudget)) highlights.push({ ...cell, tone: 'reachable' })
  }
  const saveMovement = async (command: Command) => {
    if (busy.current) return false
    busy.current = true
    setSaving(true)
    try { return await send(command) }
    finally { busy.current = false; setSaving(false) }
  }
  const shiftMarker = (tokens: readonly GmToken[], to: GmPoint, via: GmPoint[] = []) => {
    const token = tokens[0]
    if (!token || paint || castDraft || spellCast) return
    if (tokens.length !== 1) {
      setMovementMessage(t('Selecione um marcador por vez para mover.', 'Select one marker at a time to move.'))
      return
    }
    const action = token.id === selected ? mode : 'walk'
    const from = { x: token.x, y: token.y }
    if (from.x === to.x && from.y === to.y && !via.length) return
    setMovementMessage('')
    if (action === 'forced' || action === 'teleport' || action === 'reposition' || token.kind === 'object' || board.grid?.mode === 'hex') {
      void saveMovement({ type: 'combatDisplace', move: { token: token.id, round, from, to,
        mode: action === 'forced' || action === 'teleport' || action === 'reposition' ? action : 'reposition' } })
        .then(saved => { if (saved) setMode('walk') })
      return
    }
    const hero = token.heroId === undefined ? undefined : members[token.heroId - 1]?.hero
    const stats = hero ? movementRules(hero) : tokenMovementRules(board, token)
    if (!stats) {
      setMovementMessage(t('Defina a velocidade ou escolha Ajustar posição.', 'Set a speed or choose Reposition.'))
      return
    }
    const step = { actor: token.heroId ?? token.id, token: token.heroId === undefined ? true as const : undefined,
      round, from, to, rules: stats, mode: action, via, smallHeroes, geometry: 'euclidean' as const }
    if (!protagonistsTurn || combatDestinationCost(board, movement, step) === undefined) {
      setMovementMessage(t('Essa casa está fora do alcance deste movimento.', 'This cell is beyond the reach of this move.'))
      return
    }
    void saveMovement({ type: 'combatMove', step })
      .then(saved => { if (saved && action === 'jump') setMode('walk') })
  }
  const attackTarget = attack && linkedToken(board, { type: 'creature', id: attack.plan.target })
  const actingMember = attack && members[attack.plan.actor - 1]
  const caster = movingHero?.casting
  const focus = caster?.focus && tacticalSpells.get(caster.focus)
  const reactionId = opposition?.turn?.reaction
  const reactingHero = reactionId === undefined ? undefined : members[reactionId - 1]?.hero
  const openAttack = (id: number) => {
    const target = board.enemies.find(enemy => enemy.id === enemyFocus && enemy.kind !== 'npc' && enemy.hp > 0 && enemy.armor !== null) ?? firstTarget
    if (!target) return
    selectEnemy(target.id)
    chooseAttacker(id)
  }
  const openCast = (id: number) => {
    const token = linkedToken(board, { id, type: 'hero' })
    setSelected(token?.id)
    setPlacement(undefined)
    setPaint(undefined)
    chooseAttacker(undefined)
    setChoosingCastPoint(false)
    setCastDraft(newCastDraft(id, members[id - 1]?.hero?.casting?.sheet.spells[0]?.entry.id))
  }
  const closeCast = () => { setCastDraft(undefined); setChoosingCastPoint(false) }
  const moraleRule = gmRules.find(rule => rule.id === 'conduzir-inimigos')
  return <section className="solo-tactical" aria-label={t('Combate tático', 'Tactical combat')} aria-busy={saving}>
    <header className="solo-tactical-header">
      <div>
        <h3>{t('Combate tático', 'Tactical combat')}</h3>
        <p>{t('Rodada', 'Round')} {round}</p>
      </div>
      {!attack && !spellCast && !castDraft && !conclusion && <div className="solo-actions">
        <button type="button" className="button" disabled={saving || !!opposition?.turn || round >= gmLimits.number}
          onClick={() => edit(current => ({ ...current, time: { ...current.time, round: current.time.round + 1 }, acted: undefined }))}>
          <Plus size={16} aria-hidden="true" />{t('Avançar rodada', 'Advance round')}</button>
        <button type="button" className="button solo-primary" disabled={saving || !!opposition?.turn?.incoming} onClick={() => onRecord()}>
          <Flag size={16} aria-hidden="true" />{t('Registrar fim do combate', 'Record end of combat')}</button>
      </div>}
    </header>
    {!!attacks?.length && !attack && <p className="quiet">{t('Último ataque', 'Last attack')} · {t(...attacks.at(-1)!.text)}</p>}
    <div className="solo-tactical-board" data-resolving={!!(attack || spellCast || castDraft || activeHero || opposition?.turn)}>
      <div ref={mapSection} className="solo-tactical-map" inert={!!(attack || conclusion)}>
        <GmMap encounter={board} heroes={heroes} edit={edit} selected={attackTarget?.id ?? selected}
          saveUnderlay={(underlay, gridStyle) => commit(current => ({ ...current, underlay, gridStyle }))}
          highlights={highlights} onTokenMove={shiftMarker} castingArea={area}
          threatAreas={[
            ...(opposition?.turn?.breath ? [breathDrawing(opposition.turn.breath.area)] : []),
            ...(dragonBreath === 'black' ? opposition?.breaths?.flatMap(({ enemy, aim }) => {
              const token = board.enemies.some(item => item.id === enemy && item.hp > 0) && linkedToken(board, { type: 'creature', id: enemy })
              return aim && token ? [breathDrawing({ origin: { x: token.x, y: token.y },
                end: { x: token.x + aim.x, y: token.y + aim.y }, acid: true })] : []
            }) ?? [] : []),
          ]}
          placement={choosingCastPoint ? t('entrega do feitiço', 'the spell delivery') : paint ? t('marcar terreno', 'mark terrain') : pendingToken?.name}
          cancelPlacement={() => { setPlacement(undefined); setPaint(undefined); setChoosingCastPoint(false) }}
          onPlace={(x, y) => {
            if (castDraft && choosingCastPoint) {
              setCastDraft({ ...castDraft, point: { x, y }, overrides: [] })
              setChoosingCastPoint(false)
              return
            }
            if (paint) { void saveMovement({ type: 'combatTerrain', point: { x, y }, terrain: paint === 'clear' ? undefined : paint }); return }
            if (placement) void commit(current => placeParticipant(current, placement, x, y)).then(saved => { if (saved) setPlacement(undefined) })
          }} onSelect={selectToken}
          onHeroAppearance={(id, appearance, change) => edit(current => {
            const next = change(current)
            return { ...next, tokens: next.tokens.map(token => token.heroId === id ? { ...token, ...appearance } : token) }
          })}
          onInspect={token => {
            if (token?.heroId !== undefined) {
              const member = members[token.heroId - 1]
              if (member?.hero) onInspectHero(member.id)
            } else if (token) selectToken(token.id)
          }} />
      </div>
      <div className="solo-tactical-roster">
        {conclusion ?? (spellCast
          ? <CastResolution key={spellCast.key} board={board} heroes={members.map(member => member.hero)} cast={spellCast} send={send} finish={finishCast} />
          : castDraft ? <CastSetup board={board} heroes={members.map(member => member.hero)} draft={castDraft} change={next => {
            if (next.delivery !== castDraft.delivery) setChoosingCastPoint(false)
            setCastDraft(next)
          }} choosePoint={() => { setChoosingCastPoint(true); moveFocus() }} choosingPoint={choosingCastPoint} submit={startCast} close={closeCast} />
          : attack ? <>
          <AttackResolution key={attack.key} board={board} attack={attack} criticalAction={reactionId === attack.plan.actor}
            nativeTrolls={nativeTrolls} send={send} finish={finishAttack} />
          {actingMember?.hero && <button className="text-button" type="button" onClick={() => onInspectHero(actingMember.id)}>
            {t('Abrir ficha de ', 'Open sheet for ') + actingMember.hero.name}</button>}
        </> : <>
          {attackerChoice !== undefined && activeHero && <AttackSetup key={attackerChoice} board={board} movement={movement} actor={attackerChoice} hero={activeHero} targetId={enemyFocus}
            selectTarget={selectEnemy} markedTarget={attacks?.findLast(entry => entry.mark?.actor === attackerChoice)?.mark?.target}
            submit={async selection => {
              const started = await startAttack(selection)
              if (started) chooseAttacker(undefined)
              return started
            }} close={() => chooseAttacker(undefined)} />}
          {movingHero && caster && marker?.heroId && <section className="solo-caster-actions" aria-label={t('Ações de ', 'Actions for ') + movingHero.name}>
            <strong>{movingHero.name}</strong>
            <span>{movingHero.mana ?? 0} Mana</span>
            {focus && <p>{t('Concentração', 'Focus')} · {t(focus.name, focus.original)}</p>}
            {protagonistsTurn && !attackerChoice && <button type="button" className="button" disabled={!canFight(movingHero) || board.acted?.heroIds.includes(marker.heroId)}
              onClick={() => openCast(marker.heroId!)}><Sparkles size={16} aria-hidden="true" />{t('Escolher feitiço', 'Choose spell')}</button>}
            {board.acted?.heroIds.includes(marker.heroId) && <small>{t('Ação já usada nesta rodada.', 'Action used this round.')}</small>}
          </section>}
          {dragonBreath === 'black' && <details className="solo-inline-guide" open={opposition?.breaths?.some(item => !!item.aim) || undefined}>
            <summary>{t('Sopro do dragão negro', 'Black dragon breath')}</summary>
            <p>{t('O dragão exala no próximo turno dele. Saia da faixa marcada no mapa. O ácido causa d6 de dano. Reflexos reduz o dano à metade. Quem falhar fica Em Chamas (Cd4). Recarga Cd6.',
              'The dragon exhales on its next turn. Move out of the marked line. Acid deals d6 damage. Reflex halves damage. On a failure, apply Burning (Cd4). Recharge Cd6.')}</p>
          </details>}
          {dragonBreath === 'red' && <details className="solo-inline-guide">
            <summary>{t('Sopro do dragão vermelho', 'Red dragon breath')}</summary>
            <p>{t('O dragão prepara o sopro em um turno e exala no próximo. Cone Próximo, 2d6 de fogo. Reflexos reduz o dano à metade. Quem falhar fica Em Chamas (Cd4). Recarga Cd6. O dragão é imune a fogo.',
              'The dragon begins its breath on one Turn and exhales on its next. Near cone, 2d6 fire. Reflex halves damage. On a failure, apply Burning (Cd4). Recharge Cd6. The dragon is immune to fire.')}</p>
          </details>}
          {!(reactionId && attackerChoice) && <SoloOpposition board={board} movement={movement} state={opposition} heroes={members.map(member => member.hero)} saving={saving} dragonBreath={dragonBreath} enemiesHindered={enemiesHindered}
            reactAttack={reactionId !== undefined && firstTarget && canFight(reactingHero) && reactingHero?.weapons?.length
              ? () => openAttack(reactionId) : undefined}
            reactCast={reactionId !== undefined && canFight(reactingHero) && reactingHero?.casting
              ? () => openCast(reactionId) : undefined}
            save={persist} record={onRecord} inspect={onInspectHero} />}
          {!attackerChoice && board.grid?.mode !== 'hex' && <CombatMovementControls key={marker?.id} marker={marker} name={movingHero?.name ?? marker?.name}
            stats={rules} allowance={allowance} onTurn={protagonistsTurn} mode={mode} paint={paint} busy={saving}
            message={movementMessage} changeMode={next => { setMode(next); setMovementMessage(''); setPaint(undefined) }}
            saveSpeed={marker && marker.heroId === undefined && marker.kind !== 'object' ? (speed) =>
              edit(current => ({ ...current, tokens: current.tokens.map(token => token.id === marker.id ? { ...token, movementSpeed: speed } : token) }))
              : undefined}
            changePaint={next => { setPaint(next); setPlacement(undefined); setMovementMessage('') }}
            rush={movingHero ? () => { if (actor && marker) void saveMovement({ type: 'combatRush', step: { actor, round,
              from: { x: marker.x, y: marker.y }, rules } }) } : undefined} />}
          <section className="gm-panel">
            <h3>{t('Companhia', 'Company')}</h3>
            <ul className="solo-tactical-party">
              {heroes.map(hero => {
                const member = members[hero.id - 1]!
                const link = { type: 'hero' as const, id: hero.id }
                return <li key={hero.id}>
                  <span><strong>{hero.name}</strong>{hero.hp !== null && ' · ' + hero.hp + '/' + hero.maxHp + ' ' + t('PV', 'HP')}</span>
                  <div className="gm-actions-row">
                    <GmActedButton acted={board.acted?.heroIds.includes(hero.id) ?? false}
                      disabled={!!opposition?.turn || swiftOpening || movementSpentAction(board, movement, hero.id)}
                      onToggle={() => edit(current => toggleGmActed(current, 'heroIds', hero.id))} />
                    {firstTarget && canFight(member.hero) && !!member.hero?.weapons?.length && protagonistsTurn
                      && !board.acted?.heroIds.includes(hero.id) && <button className="gm-button" type="button"
                      aria-pressed={attackerChoice === hero.id} onClick={() => openAttack(hero.id)}>
                      {t('Atacar com ', 'Attack with ') + hero.name}</button>}
                    {member.hero?.casting && protagonistsTurn && !attackerChoice && marker?.heroId !== hero.id
                      && canFight(member.hero) && !board.acted?.heroIds.includes(hero.id) && <button className="gm-button" type="button"
                      onClick={() => openCast(hero.id)}>{t('Conjurar com ', 'Cast with ') + hero.name}</button>}
                    {member.hero && <button className="gm-button" type="button" onClick={() => onInspectHero(member.id)}>
                      {t('Abrir ficha de ', 'Open sheet for ') + hero.name}</button>}
                    <button className="gm-button" type="button" onClick={() => selectForMap(link)}>
                      {(linkedToken(board, link) ? t('Selecionar ', 'Select ') : t('Posicionar ', 'Place ')) + hero.name}</button>
                  </div>
                </li>
              })}
            </ul>
          </section>
          <p className="quiet">{t('Abra o nome do inimigo para ver suas ações e selecionar seu marcador.',
            'Open the enemy’s name to see its actions and select its marker.')}</p>
          <GmEnemies encounter={board} edit={edit} selected={enemyFocus}
            onSelect={selectEnemy} onPlace={id => selectForMap({ type: 'creature', id })} onMorale={() => setMorale(true)}
            onActedChange={id => {
              if (opposition?.turn?.incoming) return
              if (opposition?.turn) void persist(toggleGmActed(board, 'enemyIds', id), { ...opposition, turn: { ...opposition.turn, manual: true } })
              else edit(current => toggleGmActed(current, 'enemyIds', id))
            }} />
          {suggestion.guest && <GmEnemies npc encounter={board} edit={edit} selected={enemyFocus}
            onSelect={selectEnemy} onPlace={id => selectForMap({ type: 'creature', id })} onMorale={() => setMorale(true)} />}
        </>)}
      </div>
    </div>
    <details className="solo-guide-details" open={morale || undefined} onToggle={event => setMorale(event.currentTarget.open)}>
      <summary>{t('Moral e comportamento', 'Morale and behavior')} · Vagabond pp. 14–15</summary>
      {moraleRule?.paragraphs.map(([pt, en]) => <p key={en}>{t(pt, en)}</p>)}
    </details>
    {!attack && <button type="button" className="text-button solo-tactical-back" onClick={onBack}>
      <ChevronLeft size={16} aria-hidden="true" />{t('Voltar à situação', 'Back to the situation')}</button>}
  </section>
}

