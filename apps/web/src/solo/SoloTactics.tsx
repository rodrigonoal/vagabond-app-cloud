import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { ChevronLeft, Flag, FlaskConical, Focus, Grid2X2, Hand, PawPrint, Plus, Sparkles, Swords, UserRound, Users, WandSparkles } from 'lucide-react'
import { gmMovementOverlay } from '@vagabond/domain/gm-path'
import { deriveCharacter } from '@vagabond/domain/character'
import { gmHeroAppearance, gmLimits, linkedToken, newEncounter, placeParticipant, toggleGmActed } from '@vagabond/domain/gm-table'
import type { EncounterEdit, GmEncounter, GmHero, GmLink, GmToken } from '@vagabond/domain/gm-table'
import { statusRules } from '@vagabond/rulebook/status'
import { gmRules } from '@vagabond/rulebook/gm-rules'
import { addProfileEnemies, GmCreatureActions, GmEnemies } from '../sheet/GmEnemies'
import { gmDruidProfile } from '@vagabond/domain/gm-druid'
import type { FormDuration } from './polymorph'
import { GmMap } from '../sheet/GmMap'
import type { GmCellHighlight } from '../sheet/GmMap'
import { gmFootprintCells, gmFootprintDistance } from '@vagabond/domain/gm-grid'
import type { GmPoint } from '@vagabond/domain/gm-grid'
import { adjustCombatSpeed, canSkipCombatMove, combatDestinationCost, crowdPushMode, grappleMovementCost, movementAllowance, movementRules, movementSpentAction, reachableCombatCells, terrainBeforeIce, tokenMovementRules } from './combat-movement'
import type { CombatMovement, CombatDisplacement, PairedAction, Terrain, TravelMode } from './combat-movement'
import { CombatMovementControls } from './CombatMovementControls'
import { CombatGear } from './CombatGear'
import { SoloCombatUse } from './SoloCombatUse'
import { eurekaMargin, manaPotionNeedsRest, usableRemedies } from './combat-alchemy'
import type { CombatUse, CombatUseResult } from './combat-alchemy'
import { burnTurnDue, sludgeBurnDice } from './combat-burning'
import type { BurnedTurns, HeroBurnResult } from './combat-burning'
import { glyphActive } from './combat-glyph'
import type { CombatGlyph, GlyphPrepare } from './combat-glyph'
import { ImbueSetup } from './SoloImbue'
import { imbueBearerInSight, imbueSpell, imbueWeapons } from './weapon-imbue'
import type { WeaponImbue } from './weapon-imbue'
import { GmActedButton } from '../sheet/GmRoster'
import { GmAvatar, GmPresence } from '../sheet/GmParticipants'
import { GmInspectorFacts, GmInspectorIdentity, GmTabs } from '../sheet/GmParticipantInspector'
import type { GmInspectorView } from '../sheet/GmParticipantInspector'
import { PlayDialog } from '../sheet/PlayDialog'
import { displayName, useLanguage, useT } from '../sheet/language'
import type { HeroAttackActions, HeroLink } from './PlayArea'
import { AttackResolution, AttackSetup } from './SoloHeroAttack'
import { BeastAreaResolution, BeastAreaSetup, toggleBeastAreaTarget } from './SoloBeastArea'
import { beastAreaAction, beastAreaCells, beastAreaDrawing, beastAreaTargets } from './beast-area'
import type { BeastAreaCheck, BeastAreaDraft } from './beast-area'
import { beastRecharge } from './beast-actions'
import { activeEnemy, canAmplifyWard, canFight, knowsSwordSorcery, swiftTurnDue, swordSorceryUse } from './opposition'
import { CastResolution, CastSetup, SpellFocusControls, toggleCastTarget } from './SoloSpellCast'
import { aquaAreaCells, aquaPushAllowed, castArea, castEligible, castSelectsTargets, castTargetName, castUsesChoice, fearSources, newCastDraft, selectedCastTargets, tacticalSpells } from './spell-cast'
import type { CastDraft, TacticalCast } from './spell-cast'
import { blinkSpellActive, focusBlocked, focusMatches, focusedArea, nextFocusReview, wardedCombatants, wardSources } from './spell-focus'
import type { RoundBlinks } from './spell-focus'
import { wardReactionChoices } from './ward-reaction'
import { imbueManaActor, reservedWardMana, wardHitTarget } from './ward-hit'
import type { WardOptionsForHit } from './ward-hit'
import type { FocusSpell, RoundWards } from './spell-focus'
import { protectedConditions, sleepingToken } from './spell-effects'
import { spellSpeed } from './spell-movement'
import type { SpellSpeed } from './spell-movement'
import type { HeroSpellCondition, ObjectHold, ObjectTint, SpellProtection } from './spell-effects'
import { breathDrawing, namedDragonColor } from './dragon-breath'
import type { DragonColor } from './dragon-breath'
import { attackHits, canShakeAwake, combatWeaponOptions, grappleContestSelection } from './hero-attack'
import type { AttackCheck, AttackLog } from './hero-attack'
import { heroShoveChoices, shoveTarget } from './combat-shove'
import { eligibleCrowdTargets } from './crowd-control'
import type { CrowdControlOffer, CrowdPush } from './crowd-control'
import { crowdImpactWeapons } from './crowd-impact'
import type { Command, EncounterEnding } from './engine'
import { SoloOpposition } from './SoloOpposition'
import { WebControls } from './WebControls'
import { grippingCreatures, liveCreatureGrip } from './combat-contact'
import { rollGripEscape } from './combat-grip'
import { mesmerHeroOrder, mesmerOrderFor } from './mesmer'
import type { MesmerOrder } from './mesmer'
import type { CombatEffect, Opposition } from './opposition'
import { addSupportingCreature, placeStartingEnemies } from './tactical-setup'
import type { SupportingCreature } from './tactical-setup'
import '../sheet/gm-desk.css'
import '../sheet/gm.css'


type Props = HeroAttackActions & {
  attack?: AttackCheck; attacks?: AttackLog[]; spellCast?: TacticalCast; focusedSpells?: FocusSpell[]; nativeTrolls?: boolean; dragonBreath?: DragonColor; enemiesHindered?: boolean; conclusion?: ReactNode; send: (command: Command) => Promise<boolean>
  board?: GmEncounter; movement?: CombatMovement; opposition?: Opposition; members: readonly { id: string; hero?: HeroLink }[]
  polymorph?: readonly FormDuration[]; beastArea?: BeastAreaCheck
  crowdControl?: CrowdControlOffer; crowdReservedLuck?: number; crowdPushes?: readonly CrowdPush[]
  imbues: WeaponImbue[]; surgeUsers: string[]
  mesmerOrders?: MesmerOrder[]; itemUsePending?: CombatUseResult
  glyphs?: CombatGlyph[]; glyphReview?: GlyphPrepare
  turnBurns?: BurnedTurns; burnReview?: HeroBurnResult; roundWards?: RoundWards; roundBlinks?: RoundBlinks; objectHolds?: ObjectHold[]; objectTints?: ObjectTint[]; spellProtections?: readonly SpellProtection[]; spellHeroConditions?: HeroSpellCondition[]; spellSpeeds?: readonly SpellSpeed[]
  suggestion: { profileId: string; name: string; count: number; roster?: readonly { profileId: string; name: string; count: number; armor?: number; morale?: number | null; namedId?: string; weapon?: string; undead?: true }[]
    guest?: SupportingCreature
    defenders?: readonly SupportingCreature[]
    surround?: string }
  save: (board: GmEncounter, opposition?: Opposition, effect?: CombatEffect) => Promise<boolean>
  onBack: () => void; onRecord: (ending?: EncounterEnding) => void; onInspectHero: (id: string) => void
  contextTools?: ReactNode
  withdrawalOptions?: readonly number[]
  loneDuelist?: number
  encounterHeading?: ReactNode
  opening?: ReactNode
  openingPending?: boolean
}

const deskQuery = '(min-width: 70rem) and (min-height: 38rem)'

export default function SoloTactics({ board, movement, opposition, polymorph, beastArea, attack, attacks, crowdControl, crowdReservedLuck, crowdPushes, spellCast, focusedSpells, nativeTrolls, dragonBreath, enemiesHindered, conclusion, members, imbues, surgeUsers, mesmerOrders, itemUsePending, glyphs, glyphReview, turnBurns, burnReview, roundWards, roundBlinks, objectHolds, objectTints, spellProtections, spellHeroConditions, spellSpeeds, suggestion, save, send, startAttack, finishAttack, startCast, finishCast, startBeastArea, finishBeastArea, onBack, onRecord, onInspectHero, contextTools, withdrawalOptions, loneDuelist, encounterHeading, opening, openingPending }: Props) {
  const t = useT()
  const language = useLanguage()
  const [selected, setSelected] = useState<number>()
  const [enemyFocus, setEnemyFocus] = useState<number>()
  const [attackerChoice, chooseAttacker] = useState<number>()
  const [gearActor, chooseGearActor] = useState<number>()
  const [itemUse, chooseItemUse] = useState<{ actor: number; use: Exclude<CombatUse['use'], 'extinguish'> }>()
  const [imbueActor, chooseImbueActor] = useState<number>()
  const [castDraft, setCastDraft] = useState<CastDraft>()
  const [beastDraft, setBeastDraft] = useState<BeastAreaDraft>()
  const [choosingCastPoint, setChoosingCastPoint] = useState(false)
  const [placement, setPlacement] = useState<GmLink>()
  const [chosenMode, setMode] = useState<TravelMode | CombatDisplacement['mode']>('walk')
  const [paint, setPaint] = useState<Terrain | 'clear'>()
  const [movementMessage, setMovementMessage] = useState('')
  const [pushTarget, setPushTarget] = useState<number>()
  const [pushWeapon, setPushWeapon] = useState('')
  const [morale, setMorale] = useState(false)
  const [saving, setSaving] = useState(false)
  const [mapFocus, setMapFocus] = useState(false)
  const [enemyView, setEnemyView] = useState<GmInspectorView>('tactical')
  const [enemyHost, setEnemyHost] = useState<HTMLDivElement | null>(null)
  const inspectorId = useId()
  const busy = useRef(false)
  const desk = useRef<HTMLDivElement>(null)
  const mapSection = useRef<HTMLDivElement>(null)
  const rosterSection = useRef<HTMLElement>(null)
  const inspectorSection = useRef<HTMLElement>(null)
  const boardOpen = !!board
  useLayoutEffect(() => {
    const element = desk.current
    const workspace = element?.closest('.solo-workspace')
    if (!element || !workspace) return
    const navigation = workspace.querySelector('.solo-navigation')
    const measure = () => {
      element.style.setProperty('--solo-board-top', Math.ceil(element.getBoundingClientRect().top + window.scrollY) + 'px')
      element.parentElement?.style.setProperty('--solo-sticky-nav', Math.ceil(navigation?.getBoundingClientRect().height ?? 0) + 'px')
    }
    measure()
    const observer = new ResizeObserver(measure)
    if (navigation) observer.observe(navigation)
    for (const header of workspace.querySelectorAll('.library-header, .solo-library, .solo-procedure-header, .solo-tactical-header, .solo-tactical-tools')) observer.observe(header)
    window.addEventListener('resize', measure)
    return () => { observer.disconnect(); window.removeEventListener('resize', measure) }
  }, [boardOpen])
  const mustResolve = !!(attack || crowdControl || spellCast || beastArea || itemUsePending || glyphReview || burnReview || conclusion || opposition?.turn?.incoming || opposition?.turn?.reaction)
  useEffect(() => {
    if (!mustResolve) return
    setMapFocus(false)
  }, [mustResolve])
  const activeAttack = opposition?.turn?.incoming
  const attackerToken = activeAttack && board?.tokens.find(token => activeAttack.heroPlan
    ? token.heroId === activeAttack.heroPlan.actor : token.enemyId === activeAttack.enemy)?.id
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
  }).filter(hero => board ? board.heroIds.includes(hero.id) : loneDuelist === undefined || loneDuelist === hero.id)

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
      : <p>{suggestion.count} × {suggestion.name}</p>}
    {!!suggestion.defenders?.length && <p className="quiet">{suggestion.defenders.map(ally => ally.name).join(', ')} ·
      {' '}{t('Aliados agem ao fim do turno da companhia.', 'Allies act at the end of the company’s turn.')}</p>}
    {suggestion.guest && <p className="quiet">{suggestion.guest.name} · {t('Fora dos turnos de combate', 'Outside combat turns')}</p>}
    {opening}
    <form className="solo-inline" onSubmit={event => {
      event.preventDefault()
      if (openingPending) return
      void commit(current => {
        const encounter = suggestion.roster
          ? suggestion.roster.reduce((board, group) => addProfileEnemies(board, group.profileId, group.name, group.count, 0, group), current)
          : addProfileEnemies(current, suggestion.profileId, suggestion.name, suggestion.count)
        const guest = suggestion.guest
        const support: NonNullable<Props['suggestion']['guest']>[] = [...suggestion.defenders ?? [], ...guest ? [guest] : []]
        return placeStartingEnemies(support.reduce(addSupportingCreature, encounter), Math.random, suggestion.surround)
      })
    }}>
      <button type="submit" className="button solo-primary" disabled={saving || openingPending}><Swords size={16} aria-hidden="true" />
        {t('Abrir tabuleiro', 'Open tactical board')}</button>
      <button type="button" className="button" disabled={openingPending} onClick={onBack}>{t('Voltar à situação', 'Back to the situation')}</button>
    </form>
  </section>

  const selectableCastTokens = (current: GmEncounter, draft: CastDraft) => {
    const candidates = castEligible(current, draft, movement)
    if (draft.spellId !== 'aqua' || !castSelectsTargets(draft)) return candidates
    const levels = members.map(({ hero }) => hero?.level ?? null)
    return candidates.filter(token => aquaPushAllowed(current, draft, token, levels, objectHolds))
  }
  const selectToken = (tokenId?: number) => {
    if (spellCast || beastArea) return
    if (beastDraft) {
      if (beastDraft.kind === 'frost' && tokenId !== undefined && board
        && beastAreaTargets(board, beastDraft, movement, members.map(member => member.hero)).some(token => token.id === tokenId))
        setBeastDraft(toggleBeastAreaTarget(beastDraft, tokenId))
      return
    }
    if (castDraft) {
      if (tokenId !== undefined && castSelectsTargets(castDraft) && board && selectableCastTokens(board, castDraft).some(token => token.id === tokenId)) {
        setCastDraft(toggleCastTarget(castDraft, tokenId))
      }
      return
    }
    setMode('walk')
    setMovementMessage('')
    setSelected(tokenId)
    setEnemyFocus(board?.tokens.find(token => token.id === tokenId)?.enemyId)
    setEnemyView('tactical')
    setPlacement(undefined)
    if (inspectorSection.current && window.matchMedia(deskQuery).matches) inspectorSection.current.scrollTop = 0
  }
  const selectEnemy = (id?: number) => {
    setMode('walk')
    setPlacement(undefined)
    setSelected(id === undefined ? undefined : linkedToken(board, { type: 'creature', id })?.id)
    setEnemyFocus(id)
    setEnemyView('tactical')
  }
  const activeHero = attackerChoice === undefined ? undefined : members[attackerChoice - 1]?.hero
  const firstTarget = board.enemies.find(enemy => enemy.kind !== 'npc' && enemy.hp > 0 && enemy.armor !== null)
  const round = board.time.round
  const wardCombat = { roundWards, focusedSpells, movement, attack, spellCast, beastArea }
  const warded = wardedCombatants(board, wardCombat)
  const party = members.map(member => member.hero)
  const wardOptions = activeAttack && canAmplifyWard(activeAttack) ? wardReactionChoices(
    wardSources(board, wardCombat, { type: 'hero', id: activeAttack.hero }), party) : []
  const outgoingWards: WardOptionsForHit = hit => {
    const target = wardHitTarget(board, wardCombat, hit, nativeTrolls, party)
    if (!target) return []
    const payer = imbueManaActor(wardCombat, members.map(member => member.id), imbues)
    return wardReactionChoices(wardSources(board, wardCombat, target), party, reservedWardMana(wardCombat, payer))
  }
  const reveal = (panel: HTMLElement | null) => {
    if (!panel) return
    if (window.matchMedia(deskQuery).matches) panel.scrollTop = 0
    else panel.scrollIntoView({ block: 'start' })
  }
  const moveFocus = () => reveal(mapSection.current)
  const selectForMap = (link: GmLink) => {
    setMode('walk')
    setPaint(undefined)
    const token = linkedToken(board, link)
    setSelected(token?.id)
    setEnemyFocus(link.type === 'creature' ? link.id : undefined)
    setPlacement(token ? undefined : link)
    reveal(token && link.type === 'hero' ? inspectorSection.current : mapSection.current)
  }
  const pendingToken = placement && (placement.type === 'hero' ? heroes : board.enemies).find(item => item.id === placement.id)
  const marker = board.tokens.find(token => token.id === selected)
  const movingHero = marker?.heroId === undefined ? undefined : members[marker.heroId - 1]?.hero
  const activeForm = gmDruidProfile(movingHero?.form)
  const blinkCombat = { roundBlinks, focusedSpells, movement }
  const blink = !!marker && blinkSpellActive(board, blinkCombat, marker)
  const tokenRules = marker && tokenMovementRules(board, marker, blink)
  const asToken = tokenRules ? true : undefined
  const actor = asToken ? marker?.id : movingHero ? marker?.heroId : undefined
  const baseMovementRules = tokenRules ?? movementRules(movingHero, blink)
  const rules = adjustCombatSpeed(baseMovementRules, spellSpeed(spellSpeeds, marker?.id))
  const mode = chosenMode === 'blink' && !rules.blink ? 'walk' : chosenMode
  const smallHeroes = members.flatMap(({ hero }, index) => hero?.small ? [index + 1] : [])
  const grip = marker && liveCreatureGrip(board, marker, movement)
  const pushOptions = actor && movingHero && !grip && crowdPushMode(mode) ? (crowdPushes ?? []).flatMap(push => {
    if (push.actor !== actor || push.round !== round) return []
    const pair = shoveTarget(board, actor, push.target)
    return pair && gmFootprintDistance(pair.source, pair.marker, false) <= 2 ? [{ id: pair.enemy.id, name: pair.enemy.name }] : []
  }) : []
  const pushing = pushOptions.find(target => target.id === pushTarget)
  const pushArms = movingHero && actor && pushOptions.length ? crowdImpactWeapons(combatWeaponOptions(board, actor, movingHero, movement)) : []
  const impactWeapon = pushArms.find(option => option.id === pushWeapon) ?? pushArms[0]
  const rawAllowance = actor ? movementAllowance(board, movement, actor, rules, asToken) : undefined
  const dragCost = marker && grip ? grappleMovementCost(board, marker, movement, smallHeroes) : 1
  const allowance = rawAllowance && dragCost === 2 ? { ...rawAllowance, remaining: rawAllowance.remaining / dragCost,
    remainingFor: (mode: TravelMode) => rawAllowance.remainingFor(mode) / (mode === 'blink' || mode === 'phase' ? 1 : dragCost) } : rawAllowance
  const swiftOpening = swiftTurnDue(board, opposition)
  const focused = (focusedSpells ?? []).flatMap(effect => {
    const member = members[effect.plan.actor - 1]
    return member?.hero?.casting && focusMatches(effect, member.hero.casting.focus, member.hero.casting.focusKey)
      ? [{ effect, hero: member.hero }] : []
  })
  const immunities = protectedConditions(spellProtections, marker?.id)
  const charmers = marker?.heroId !== undefined
    ? spellHeroConditions?.filter(effect => effect.actor === marker.heroId && !effect.outsideArea).map(effect => effect.duration.charmCaster)
    : board.enemies.find(enemy => enemy.id === marker?.enemyId)?.effects?.filter(effect => !effect.spell?.outsideArea).map(effect => effect.spell?.charmCaster)
  const fears = marker?.heroId !== undefined
    ? spellHeroConditions?.filter(effect => effect.actor === marker.heroId && !effect.outsideArea).map(effect => effect.duration.fear)
    : board.enemies.find(enemy => enemy.id === marker?.enemyId)?.effects?.filter(effect => !effect.spell?.outsideArea).map(effect => effect.spell?.fear)
  const fearNames = [...new Set(fears?.flatMap(fear => {
    const source = board.tokens.find(token => token.id === fear?.source)
    return source ? [castTargetName(board, source, members.map(member => member.hero?.name ?? '')) || t('Objeto', 'Object')] : []
  }))]
  const charmerNames = [...new Set(charmers?.flatMap(id => {
    const name = id === undefined ? undefined : members[id - 1]?.hero?.name
    return name ? [name] : []
  }))]
  const webTarget = marker?.web ? marker : marker && board.tokens.find(token => token.web?.target === marker.id)
  const heldObject = marker?.kind === 'object' && objectHolds?.filter(hold => hold.token === marker.id && !hold.outsideArea)
  const focusDue = focused.filter(({ effect, hero }) => canFight(hero) && !focusBlocked(hero.conditionIds)
    && nextFocusReview(board, effect, movement, hero.conditionIds?.includes('dazed')))
  const actorOwesFocus = (id?: number) => focusDue.some(({ effect }) => effect.plan.actor === id)
  const heroBurnActor = !opposition?.turn && board.enemies.some(enemy => enemy.kind !== 'npc' && enemy.hp > 0) ? members.findIndex(({ hero }, index) =>
    board.heroIds.includes(index + 1) && (hero?.hp ?? 0) > 0
    && (!!hero?.burns?.length || sludgeBurnDice(board, movement, { type: 'hero', id: index + 1 }).length > 0)
    && !board.acted?.heroIds.includes(index + 1)
    && burnTurnDue(turnBurns, round, 'heroes', index + 1)) + 1 : 0
  const protagonistsTurn = !opposition?.turn && !opposition?.routed && !attack && !crowdControl && !spellCast && !beastArea && !itemUsePending && !glyphReview && !swiftOpening && !heroBurnActor && !burnReview
  const heroControlled = (id: number) => !!mesmerHeroOrder(board, mesmerOrders, id)
  const activeGlyphs = (glyphs ?? []).filter(glyph => {
    const hero = members[glyph.actor - 1]?.hero
    return !!hero && glyphActive(glyph, round, hero.hp, hero.casting?.focusKey)
  })
  const gearSpending = (id: number, attack = false) => {
    const hero = members[id - 1]?.hero
    const eligible = protagonistsTurn && !conclusion && !actorOwesFocus(id) && canFight(hero) && !heroControlled(id)
      && (attack || !hero?.conditionIds?.includes('berserk'))
    const token = linkedToken(board, { id, type: 'hero' })
    const rules = adjustCombatSpeed(movementRules(hero), spellSpeed(spellSpeeds, token?.id))
    return { action: eligible && !board.acted?.heroIds.includes(id),
      move: eligible && rules.speed > 0 && rules.footing !== 'dazed' && rules.footing !== 'prone-dazed'
        && canSkipCombatMove(board, movement, id) }
  }
  const canPair = (id: number, kind: PairedAction) => {
    const hero = members[id - 1]?.hero
    return protagonistsTurn && !conclusion && !actorOwesFocus(id) && canFight(hero) && !heroControlled(id)
      && (kind === 'attack' || !hero?.conditionIds?.includes('berserk'))
      && knowsSwordSorcery(hero?.heroClass, hero?.level) && swordSorceryUse(board, movement, opposition, id, kind) === 'second'
  }
  const actionAvailable = (id: number, kind: PairedAction) => {
    const hero = members[id - 1]?.hero
    if (hero?.form && !hero.form.ownActions && kind === 'cast') return false
    const feral = kind === 'attack' && protagonistsTurn && !actorOwesFocus(id) && canFight(hero) && !heroControlled(id)
      && polymorph?.some(form => form.actor === id && form.feralRound === round)
    return !!feral || gearSpending(id, kind === 'attack').action || canPair(id, kind)
  }
  const gearChoices = gearActor === undefined ? undefined : members[gearActor - 1]?.hero?.equipment
  const itemChoices = itemUse && members[itemUse.actor - 1]?.hero?.battleItems
  const selectedSheet = movingHero?.battleItems && deriveCharacter(movingHero.battleItems)
  const itemSpending = (id: number, sheet: NonNullable<typeof selectedSheet>) => {
    const spending = gearSpending(id)
    return { action: spending.action, move: spending.move && sheet.countPerk('deft-hands') > 0 }
  }
  const selectedItemSpending = marker?.heroId && selectedSheet ? itemSpending(marker.heroId, selectedSheet) : undefined
  const preparing = imbueActor === undefined ? undefined : members[imbueActor - 1]?.hero
  const preparedByActor = imbues.find(entry => entry.caster === preparing?.id && entry.continual)
  const wielders = preparing?.casting && members.flatMap(({ id, hero }, index) => {
    if (!hero?.equipment || !imbueBearerInSight(board, imbueActor!, index + 1, movement)) return []
    const sheet = id === preparing.id ? preparing.casting!.sheet : deriveCharacter(hero.equipment)
    const weapons = imbueWeapons(sheet).filter(weapon => !imbues.some(entry =>
      entry.weapon === weapon.id && entry.wielder === id && entry.caster !== preparing.id))
    return weapons.length ? [{ id, name: hero.name, weapons }] : []
  })
  const preparedAttacks = imbues.flatMap(prepared => {
    const casterActor = members.findIndex(member => member.id === prepared.caster) + 1
    const caster = members[casterActor - 1]?.hero
    return prepared.wielder === activeHero?.id && caster?.casting && canFight(caster)
      ? [{ prepared, caster: caster.casting, surgeUsed: surgeUsers.includes(prepared.caster),
        fearSources: prepared.spell === 'fear' ? fearSources(board, casterActor, movement,
          new Set(members.flatMap((member, index) => member.hero?.conditionIds?.includes('invisible') ? [index + 1] : [])),
          caster.conditionIds?.includes('blinded')).map(token => ({ id: token.id, enemyId: token.enemyId,
            name: castTargetName(board, token, members.map(member => member.hero?.name ?? '')) || t('Objeto', 'Object') })) : undefined,
      }] : []
  })
  const canOpenImbue = (id: number) => {
    const hero = members[id - 1]?.hero
    if (!hero?.casting) return false
    const { move } = gearSpending(id)
    return hero.casting.sheet.gear.castingEquipment?.ready !== false && (actionAvailable(id, 'cast')
      || move && hero.casting.sheet.heroClass?.id === 'magus' && imbues.some(entry => entry.caster === hero.id && entry.continual))
  }
  const travelMode = mode === 'forced' || mode === 'teleport' || mode === 'reposition' ? undefined : mode
  const overlayBudget = travelMode && allowance?.[travelMode] ? travelMode === 'jump' ? rules.speed / 2
    : allowance.remainingFor(travelMode) / (travelMode !== 'blink' && (rules.footing === 'prone' || rules.footing === 'prone-dazed') ? 2 : 1) : 0
  const terrainCells = new Set([...Object.keys(movement?.terrain ?? {}), ...movement?.aquaWater ?? []])
  const highlights: GmCellHighlight[] = [...terrainCells].map(cell => {
    const [x, y] = cell.split(',').map(Number)
    const tone = terrainBeforeIce(movement, cell)
    return { x: x!, y: y!, tone: tone === 'wall' ? 'wall' : movement?.frozenWater?.includes(cell) ? 'ice' : tone === 'water' ? 'water' : 'difficult' }
  })
  for (const cell of new Set(movement?.sludge?.flatMap(patch => patch.cells))) {
    if (movement?.terrain[cell] === 'wall') continue
    const [x, y] = cell.split(',').map(Number)
    highlights.push({ x: x!, y: y!, tone: 'sludge' })
  }
  const shove = attack?.plan.shove && attackHits(attack) && shoveTarget(board, attack.plan.actor, attack.plan.target)
  const shoveOptions = shove && attack?.plan.shove ? heroShoveChoices(board, shove, attack.plan.shove, movement, !opposition?.turn) : []
  for (const choice of shoveOptions) {
    if (choice.kind === 'push') highlights.push({ ...choice.to, tone: 'reachable' })
  }
  const castPreview = spellCast?.plan ?? castDraft
  const currentFocus = spellCast?.plan.upkeep ? focused.find(({ effect }) => effect.key === spellCast.plan.upkeep?.source)
    : focused.find(({ effect }) => effect.plan.actor === marker?.heroId) ?? focusDue[0]
  const beastPreview = beastArea?.draft ?? beastDraft
  const area = beastPreview ? beastAreaDrawing(board, beastPreview)
    : currentFocus && (!castPreview || spellCast?.plan.upkeep) ? focusedArea(board, currentFocus.effect) : castPreview && castArea(board, castPreview)
  if (beastPreview) {
    const party = members.map(member => member.hero)
    for (const cell of beastAreaCells(board, beastPreview, movement)) highlights.push({ ...cell, tone: 'spell-eligible' })
    const targets = beastArea ? board.tokens.filter(token => beastArea.creatures.includes(token.id)
      || beastArea.saves.some(save => save.token === token.id)) : beastAreaTargets(board, beastPreview, movement, party)
      .filter(token => beastPreview.kind === 'gas' || beastPreview.chosen.includes(token.id))
    for (const token of targets) for (const cell of gmFootprintCells(token)) highlights.push({ ...cell, tone: 'spell-target' })
  }
  if (castPreview) {
    const eligible = castDraft ? selectableCastTokens(board, castDraft) : []
    const targeted = new Set(spellCast ? spellCast.plan.targets.map(target => target.token) : castDraft && selectedCastTargets(board, castDraft, movement).map(target => target.id))
    for (const token of (spellCast ? board.tokens.filter(token => targeted.has(token.id)) : eligible)) {
      for (const cell of gmFootprintCells(token, board.grid?.mode === 'hex')) {
        highlights.push({ ...cell, tone: targeted.has(token.id) ? 'spell-target' : 'spell-eligible' })
      }
    }
    if (castPreview.spellId === 'aqua' && (castPreview.aqua || !castUsesChoice(castPreview.delivery))) {
      for (const cell of aquaAreaCells(board, { ...castPreview, aqua: castPreview.aqua ?? 'fill' }, movement)) {
        const [x, y] = cell.split(',').map(Number)
        highlights.push({ x: x!, y: y!, tone: 'spell-eligible' })
      }
    }
  }
  if (!paint && marker && protagonistsTurn && !castDraft && !beastDraft && !mesmerOrderFor(board, mesmerOrders, marker) && board.grid?.mode !== 'hex') {
    const cells = actor && travelMode && (travelMode === 'blink' || grip)
      ? reachableCombatCells(board, movement, actor, rules, travelMode, asToken, smallHeroes, grip ? true : undefined)
      : gmMovementOverlay(marker, board.columns, board.rows, overlayBudget)
    for (const { x, y } of cells) highlights.push({ x, y, tone: 'reachable' })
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
    if (!token || paint || castDraft || beastDraft || spellCast || beastArea || mesmerOrderFor(board, mesmerOrders, token)) return
    if (tokens.length !== 1) {
      setMovementMessage(t('Selecione um marcador por vez para mover.', 'Select one marker at a time to move.'))
      return
    }
    const action = token.id === selected ? mode : 'walk'
    const from = { x: token.x, y: token.y }
    if (from.x === to.x && from.y === to.y && !via.length) return
    setMovementMessage('')
    if (objectHolds?.some(hold => hold.token === token.id && !hold.outsideArea)) {
      selectToken(token.id)
      setMovementMessage(t('Imobilizar impede mover este objeto.', 'Hold prevents moving this object.'))
      return
    }
    if (action === 'forced' || action === 'teleport' || action === 'reposition' || token.kind === 'object' || board.grid?.mode === 'hex') {
      void saveMovement({ type: 'combatDisplace', move: { token: token.id, round, from, to,
        mode: action === 'forced' || action === 'teleport' || action === 'reposition' ? action : 'reposition' } })
        .then(saved => { if (saved) setMode('walk') })
      return
    }
    const hero = token.heroId === undefined ? undefined : members[token.heroId - 1]?.hero
    const blink = blinkSpellActive(board, blinkCombat, token)
    const stats = hero ? movementRules(hero, blink) : tokenMovementRules(board, token, blink)
    if (!stats) {
      setMovementMessage(t('Defina a velocidade ou escolha Ajustar posição.', 'Set a speed or choose Reposition.'))
      return
    }
    const step = { actor: token.heroId ?? token.id, token: token.heroId === undefined ? true as const : undefined,
      round, from, to, rules: stats, mode: action, via, smallHeroes, geometry: 'euclidean' as const, dragGrip: token.grip ? true as const : undefined,
      pushEnemy: token.id === selected && pushing && impactWeapon ? pushing.id : undefined }
    if (actorOwesFocus(token.heroId)) {
      setMovementMessage(t('Confira a Concentração deste personagem antes de se mover.', 'Review this character’s Focus before moving.'))
      return
    }
    if (!protagonistsTurn || combatDestinationCost(board, movement, step, spellSpeed(spellSpeeds, token.id)) === undefined) {
      setMovementMessage(t('Essa casa está fora do alcance deste movimento.', 'This cell is beyond the reach of this move.'))
      return
    }
    void saveMovement({ type: 'combatMove', step, ...(step.pushEnemy !== undefined && { pushWeapon: impactWeapon?.id }) })
      .then(saved => { if (saved && (action === 'jump' || action === 'blink')) setMode('walk') })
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
    setMapFocus(false)
    reveal(inspectorSection.current)
  }
  const openCast = (id: number, spellId?: string) => {
    const token = linkedToken(board, { id, type: 'hero' })
    setSelected(token?.id)
    setEnemyFocus(undefined)
    setPlacement(undefined)
    setPaint(undefined)
    chooseAttacker(undefined)
    setChoosingCastPoint(false)
    setCastDraft({ ...newCastDraft(id, spellId ?? members[id - 1]?.hero?.casting?.sheet.spells[0]?.entry.id),
      ...(spellId === 'polymorph' && { targets: token ? [token.id] : [], focus: true }) })
    setMapFocus(false)
    reveal(inspectorSection.current)
  }
  const closeCast = () => { setCastDraft(undefined); setChoosingCastPoint(false) }
  const moraleRule = gmRules.find(rule => rule.id === 'conduzir-inimigos')
  const enemy = board.enemies.find(item => item.id === enemyFocus)
  const selectedHero = heroes.find(hero => hero.id === marker?.heroId)
  const sleeper = marker && sleepingToken(board, spellHeroConditions, marker) ? marker : undefined
  const canWake = sleeper && protagonistsTurn ? heroes.filter(hero =>
    gearSpending(hero.id).action && canShakeAwake(board, hero.id, sleeper, movement)) : []
  const actionOpen = !!(attack || crowdControl || spellCast || beastArea || itemUsePending || glyphReview || castDraft || beastDraft || attackerChoice || conclusion)
  const crowdHero = crowdControl && members[crowdControl.actor - 1]?.hero
  const crowdEligible = crowdControl && eligibleCrowdTargets(board, crowdControl.actor, crowdHero, movement, undefined, !opposition?.turn)
  const openEnemy = (id?: number) => {
    selectEnemy(id)
    reveal(inspectorSection.current)
  }
  const showPanel = (panel: HTMLElement | null) => {
    reveal(panel)
    panel?.focus({ preventScroll: true })
  }
  const movementPanel = !attackerChoice && board.grid?.mode !== 'hex' && <CombatMovementControls key={marker?.id} marker={marker}
    stats={rules} allowance={allowance} onTurn={protagonistsTurn && !actorOwesFocus(marker?.heroId) && !mesmerOrderFor(board, mesmerOrders, marker)} mode={mode} paint={paint} busy={saving}
    crowd={pushOptions.length && impactWeapon ? { targets: pushOptions, target: pushing?.id, weapons: pushArms, weapon: impactWeapon.id, selectTarget: setPushTarget, selectWeapon: setPushWeapon } : undefined}
    message={movementMessage} changeMode={next => { setMode(next); setMovementMessage(''); setPaint(undefined) }}
    saveSpeed={marker && marker.heroId === undefined && marker.kind !== 'object' ? (speed) =>
      edit(current => ({ ...current, tokens: current.tokens.map(token => token.id === marker.id ? { ...token, movementSpeed: speed } : token) }))
      : undefined}
    changePaint={next => { setPaint(next); setPlacement(undefined); setMovementMessage(''); if (next) moveFocus() }}
    rush={movingHero ? () => { if (actor && marker) void saveMovement({ type: 'combatRush', step: { actor, round,
      from: { x: marker.x, y: marker.y }, rules: baseMovementRules } }) } : undefined} />
  return <section className="solo-tactical" aria-label={t('Combate tático', 'Tactical combat')} aria-busy={saving}>
    <header className="solo-tactical-header">
      <div className="solo-tactical-title">
        {encounterHeading ?? <h3>{t('Combate tático', 'Tactical combat')}</h3>}
        <span>{t('Rodada', 'Round')} <strong>{round}</strong></span>
      </div>
      <div className="solo-tactical-tools">
        <button type="button" className="gm-button solo-focus-map" aria-pressed={mapFocus} onClick={() => setMapFocus(!mapFocus)}>
          <Focus size={16} aria-hidden="true" />{t('Focar mapa', 'Focus map')}</button>
        {contextTools}
        {!actionOpen && <>
        <button type="button" className="gm-button" disabled={saving || !!opposition?.turn || !!heroBurnActor || !!burnReview || focusDue.length > 0 || round >= gmLimits.number}
          onClick={() => edit(current => ({ ...current, time: { ...current.time, round: current.time.round + 1 }, acted: undefined }))}>
          <Plus size={16} aria-hidden="true" />{t('Avançar rodada', 'Advance round')}</button>
        <button type="button" className="gm-button" disabled={saving || mustResolve} onClick={() => onRecord()}>
          <Flag size={16} aria-hidden="true" />{t('Registrar fim do combate', 'Record end of combat')}</button>
        </>}
        {!attack && !crowdControl && <button type="button" className="gm-button" onClick={onBack}>
          <ChevronLeft size={16} aria-hidden="true" />{t('Voltar à situação', 'Back to the situation')}</button>}
      </div>
    </header>
    <nav className="solo-tactical-jump" aria-label={t('Áreas do combate', 'Combat areas')}>
      <button className="gm-button" type="button" onClick={() => showPanel(mapSection.current)}>
        <Grid2X2 size={15} aria-hidden="true" />{t('Mapa', 'Map')}</button>
      <button className="gm-button" type="button" onClick={() => showPanel(rosterSection.current)}>
        <Users size={15} aria-hidden="true" />{t('Participantes', 'Participants')}</button>
      <button className="gm-button" type="button" onClick={() => showPanel(inspectorSection.current)}>
        <Swords size={15} aria-hidden="true" />{t('Turno e ações', 'Turn and actions')}</button>
    </nav>
    <div className="solo-tactical-board" data-map-focus={mapFocus} ref={desk}>
      <div ref={mapSection} className="solo-tactical-map" tabIndex={-1} inert={!!(attack || crowdControl || conclusion)}>
        <GmMap encounter={board} heroes={heroes} edit={edit} objectColors={objectTints && new Map(objectTints.filter(tint => !tint.outsideArea)
          .map(({ token, color }) => [token, color]))} selected={attackTarget?.id ?? selected} fitOnLoad
          saveUnderlay={(underlay, gridStyle) => commit(current => ({ ...current, underlay, gridStyle }))}
          highlights={highlights} onTokenMove={shiftMarker} castingArea={area}
          preparedAreas={activeGlyphs.map(glyph => ({ tool: 'glyph', origin: glyph.point, steps: 0, widthSteps: 0, heightSteps: 0 }))}
          threatAreas={[
            ...(opposition?.turn?.breath ? [breathDrawing(opposition.turn.breath.area)] : []),
            ...(opposition?.breaths?.flatMap(({ enemy, aim }) => {
              const dragon = board.enemies.find(item => item.id === enemy && item.hp > 0)
              const token = dragon && (dragonBreath ?? namedDragonColor(dragon)) === 'black' && linkedToken(board, { type: 'creature', id: enemy })
              return aim && token ? [breathDrawing({ origin: { x: token.x, y: token.y },
                end: { x: token.x + aim.x, y: token.y + aim.y }, acid: true })] : []
            }) ?? []),
          ]}
          placement={choosingCastPoint ? beastDraft ? t('mirar o cone', 'aim the cone') : t('entrega do feitiço', 'the spell delivery')
            : paint ? t('marcar terreno', 'mark terrain') : pendingToken?.name}
          cancelPlacement={() => { setPlacement(undefined); setPaint(undefined); setChoosingCastPoint(false) }}
          onPlace={(x, y) => {
            if (beastDraft && choosingCastPoint) {
              setBeastDraft({ ...beastDraft, point: { x, y } })
              setChoosingCastPoint(false)
              reveal(inspectorSection.current)
              return
            }
            if (castDraft && choosingCastPoint) {
              setCastDraft({ ...castDraft, point: { x, y }, overrides: [] })
              setChoosingCastPoint(false)
              reveal(inspectorSection.current)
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
            } else if (token?.enemyId !== undefined) openEnemy(token.enemyId)
            else if (token) {
              selectToken(token.id)
              reveal(inspectorSection.current)
            }
          }} />
        {!!movement?.sludge?.length && <small className="quiet">{t('Gosma · Terreno difícil', 'Goop · Difficult Terrain')}
          {movement.sludge.some(patch => patch.caustic) && ' · ' + t('Gosma cáustica causa d6 de Ácido no início do turno.', 'Caustic Goop deals d6 Acid at the start of the turn.')}</small>}
      </div>
      <aside className="solo-tactical-inspector" id={`${inspectorId}-actions`} ref={inspectorSection} tabIndex={-1} aria-label={t('Turno e ações', 'Turn and actions')}>
        {conclusion ?? (glyphReview ? <section className="solo-card" aria-label={t('Preparo de Glifo pendente', 'Pending Glyph preparation')}>
          <h3>{glyphReview.glyph.name} · {t('Glifo', 'Glyph')}</h3>
          <button type="button" className="button solo-primary" disabled={saving}
            onClick={() => void saveMovement({ type: 'glyphApply', key: glyphReview.glyph.key })}>
            {t('Concluir preparo do Glifo', 'Finish preparing Glyph')}
          </button>
        </section> : itemUsePending ? <section className="solo-card" aria-label={t('Uso de item pendente', 'Pending item use')}>
          <h3>{itemUsePending.actorName} · {t(...itemUsePending.subject)}</h3>
          {itemUsePending.restoredMana !== undefined && <p>+{itemUsePending.restoredMana} Mana</p>}
          {itemUsePending.healed !== undefined && <p>+{itemUsePending.healed} {t('PV', 'HP')}</p>}
          <button type="button" className="button solo-primary" disabled={saving}
            onClick={() => void saveMovement({ type: 'combatUseApply', key: itemUsePending.key })}>
            {t('Concluir uso de item', 'Finish using item')}
          </button>
        </section> : beastArea ? <BeastAreaResolution key={beastArea.key} board={board} heroes={members.map(member => member.hero)}
          attempt={beastArea} protectedEnemies={warded.enemies} wardOptions={outgoingWards} send={saveMovement} saving={saving} finish={critical => {
            setSaving(true)
            void finishBeastArea(beastArea.key, critical).finally(() => setSaving(false))
          }} /> : beastDraft ? <BeastAreaSetup board={board} heroes={members.map(member => member.hero)} movement={movement}
          draft={beastDraft} change={setBeastDraft} saving={saving} aim={() => { setChoosingCastPoint(true); moveFocus() }}
          close={() => { setBeastDraft(undefined); setChoosingCastPoint(false) }} submit={() => {
            setSaving(true)
            void startBeastArea(beastDraft).then(started => { if (started) setBeastDraft(undefined) }).finally(() => setSaving(false))
          }} /> : spellCast
          ? <CastResolution key={spellCast.key} board={board} heroes={party} cast={spellCast} send={send} finish={finishCast}
            protectedEnemies={warded.enemies} wardOptions={outgoingWards} />
          : castDraft ? <CastSetup board={board} movement={movement} spellHeroConditions={spellHeroConditions} objectHolds={objectHolds}
            heroes={members.map(member => member.hero)} draft={castDraft} glyphs={activeGlyphs} change={next => {
            if (next.delivery !== castDraft.delivery) setChoosingCastPoint(false)
            setCastDraft(next)
          }} choosePoint={() => { setChoosingCastPoint(true); moveFocus() }} choosingPoint={choosingCastPoint} submit={startCast} close={closeCast} />
          : crowdControl && !attack?.plan.shove?.crowdControl ? <section className="solo-card" aria-label={t('Controle de Campo', 'Crowd Control')}>
            <h3>{t('Controle de Campo', 'Crowd Control')} · {crowdHero?.name}</h3>
            <p>{crowdControl.source === 'approach' ? t('Um inimigo entrou em alcance Imediato.', 'An enemy moved within Close range.')
              : t('Teste de ataque com uma arma de Defesa.', 'Attack Check with a Defense Weapon.')}</p>
            <div className="solo-actions">
              {board.enemies.filter(enemy => crowdControl.targets.includes(enemy.id) && crowdEligible?.includes(enemy.id)).map(enemy =>
                <button key={enemy.id} type="button" className="button solo-primary" disabled={saving} onClick={() => void startAttack({
                  actor: crowdControl.actor, target: enemy.id, weapon: 'shove', skill: 'brawl', shove: true, crowdControl: true,
                  alternate: false, circumstance: 'normal', spendLuck: false, close: true, relation: 'ordinary', flanked: false, steadyAim: false,
                })}>{t('Empurrar', 'Shove')} · {enemy.name}</button>)}
              <button type="button" className="button" disabled={saving} onClick={() => void saveMovement({ type: 'crowdSkip', actor: crowdControl.actor })}>
                {t('Deixar passar', 'Pass')}</button>
            </div>
          </section> : attack ? <>
          <AttackResolution key={attack.key} board={board} movement={movement} attack={attack} shoveOptions={shoveOptions}
            reservedLuck={attack.plan.shove?.crowdControl ? crowdReservedLuck : undefined} criticalAction={reactionId === attack.plan.actor}
            nativeTrolls={nativeTrolls} send={send} finish={finishAttack} wardOptions={outgoingWards}
            wardCaster={attack.ward && party[attack.ward.actor - 1]?.name} />
          {actingMember?.hero && <button className="text-button" type="button" onClick={() => onInspectHero(actingMember.id)}>
            {t('Abrir ficha de ', 'Open sheet for ') + actingMember.hero.name}</button>}
        </> : <>
          {attackerChoice !== undefined && activeHero && <AttackSetup key={attackerChoice} board={board} movement={movement} actor={attackerChoice} hero={activeHero} targetId={enemyFocus}
            livingHeroes={new Set(members.flatMap((member, index) => (member.hero?.hp ?? 0) > 0 ? [index + 1] : []))}
            ownTurn={!opposition?.turn}
            imbues={preparedAttacks} selectTarget={selectEnemy} markedTarget={attacks?.findLast(entry => entry.mark?.actor === attackerChoice)?.mark?.target}
            submit={async selection => {
              const started = await startAttack(selection)
              if (started) chooseAttacker(undefined)
              return started
            }} close={() => chooseAttacker(undefined)} />}
          {focused.map(({ effect, hero }) => <SpellFocusControls key={effect.key + ':' + round + ':' + effect.seen.join(',')} board={board} movement={movement}
            focus={effect} hero={hero} heroes={members.map(member => member.hero)} ready={protagonistsTurn && !attackerChoice && !saving}
            inspect={() => onInspectHero(hero.id)} start={startCast} end={() => send({ type: 'focusDrop', source: effect.key })} />)}
          {!attackerChoice && activeGlyphs.length > 0 && <section className="solo-card" aria-label={t('Glifos preparados', 'Prepared Glyphs')}>
            <h4>{t('Glifos preparados', 'Prepared Glyphs')}</h4>
            {activeGlyphs.map(glyph => {
              const hero = members[glyph.actor - 1]?.hero
              const name = displayName(language, tacticalSpells.get(glyph.spellId)!)
              const enabled = canFight(hero) && !!hero?.casting && !actorOwesFocus(glyph.actor) && !swiftOpening && !opposition?.routed
                && !opposition?.turn?.incoming && !opposition?.turn?.reaction && !heroBurnActor && !burnReview
              return <div key={glyph.key} className="solo-state-stack">
                <strong>{name} · {glyph.point.x + 1}, {glyph.point.y + 1}</strong>
                <div className="solo-actions">
                  <button type="button" className="gm-button" disabled={saving || !enabled} onClick={() => {
                    openCast(glyph.actor)
                    setCastDraft({ ...newCastDraft(glyph.actor, glyph.spellId), delivery: 'glyph', glyph: glyph.key, point: glyph.point })
                  }}>{t('Disparar Glifo de ', 'Trigger Glyph of ') + name}</button>
                  <button type="button" className="text-button" disabled={saving} onClick={() => void saveMovement({ type: 'glyphDrop', key: glyph.key })}>
                    {t('Desfazer Glifo', 'Dismiss Glyph')}</button>
                </div>
              </div>
            })}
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
          {!attack && !(reactionId && attackerChoice) && <SoloOpposition startAttack={startAttack} board={board} movement={movement} mesmerOrders={mesmerOrders} objectHolds={objectHolds}
            mesmerAttack={firstTarget && !attackerChoice ? openAttack : undefined} spellHeroConditions={spellHeroConditions} spellSpeeds={spellSpeeds} state={opposition} heroes={members.map(member => member.hero)} protectedEnemies={warded.enemies} imbues={imbues} saving={saving} focusPending={focusDue.length > 0} dragonBreath={dragonBreath} enemiesHindered={enemiesHindered}
            turnBurns={turnBurns} burnReview={burnReview} heroBurnActor={heroBurnActor} send={saveMovement} wardOptions={wardOptions}
            wallDefenders={suggestion.defenders?.map(defender => defender.namedId)}
            reactAttack={reactionId !== undefined && firstTarget && canFight(reactingHero) && reactingHero?.weapons?.length
              ? () => openAttack(reactionId) : undefined}
            reactCast={reactionId !== undefined && canFight(reactingHero) && reactingHero?.casting
              ? () => openCast(reactionId) : undefined}
            save={persist} record={onRecord} inspect={onInspectHero} />}
          {!attackerChoice && selectedHero && movingHero && <section className="gm-panel solo-selected-hero" aria-label={t('Ações de ', 'Actions for ') + movingHero.name}>
            <GmInspectorIdentity name={selectedHero.name} avatar={<GmAvatar {...selectedHero} />}
              subtitle={[selectedHero.ancestry, selectedHero.heroClass, selectedHero.level && t('Nível ', 'Level ') + selectedHero.level].filter(Boolean).join(' · ')}
              status={<GmPresence placed />} />
            <GmInspectorFacts items={[
              [t('PV', 'HP'), selectedHero.hp === null ? '—' : `${selectedHero.hp}/${selectedHero.maxHp}`],
              [t('Mana', 'Mana'), selectedHero.mana],
              [t('Armadura', 'Armor'), selectedHero.armor ?? '—'],
              ...(selectedSheet && eurekaMargin(selectedSheet) !== undefined
                ? [[t('Estudo', 'Studied dice'), movingHero.battleItems?.tracking?.counters?.study ?? 0] as const] : []),
            ]} />
            {!!movingHero.conditions?.length && <ul className="solo-party-conditions" aria-label={t('Estados', 'Conditions')}>
              {movingHero.conditions.map((condition, index) => <li key={condition[1] + ':' + index}>{t(...condition)}</li>)}
            </ul>}
            {grip?.kind === 'hero-grapple' && <button className="gm-button" type="button" disabled={saving || mustResolve}
              onClick={() => void saveMovement({ type: 'releaseGrapple', actor: selectedHero.id, target: grip.target, round })}>
              {t('Soltar', 'Release')} {grip.victim.name}</button>}
            {marker && grippingCreatures(board, marker.id, movement).map(source => <div key={source.id} className="solo-actions">
              <small>{t('Contido por', 'Restrained by')} · {source.name}</small>
              {(['fortitude', 'reflex'] as const).map(save => movingHero.saves?.[save] != null && <button key={save} type="button"
                className="gm-button" disabled={saving || !gearSpending(selectedHero.id).action}
                onClick={() => {
                  const roll = rollGripEscape(movingHero, selectedHero.id, source.id, round, save)
                  if (roll) void saveMovement({ type: 'gripEscape', roll })
                }}>{save === 'fortitude' ? t('Escapar · Fortitude', 'Escape · Endure') : t('Escapar · Reflexos', 'Escape · Reflex')}
                {' '}{movingHero.saves[save]}</button>)}
            </div>)}
            {warded.heroes.has(selectedHero.id) && <small>{displayName(language, tacticalSpells.get('ward')!)} · +1 {t('Armadura', 'Armor')}</small>}
            {charmerNames.length > 0 && <small>{t('Enfeitiçado por', 'Charmed by')} · {charmerNames.join(', ')}</small>}
            {fearNames.length > 0 && <small>{t('Amedrontado por', 'Frightened by')} · {fearNames.join(', ')}</small>}
            {immunities.size > 0 && <small>{t('Imunidades temporárias', 'Temporary immunities')} · {Array.from(immunities, id =>
              t(statusRules[id].pt.name, statusRules[id].en.name)).join(', ')}</small>}
            {focus && <small>{t('Concentração', 'Focus')} · {t(focus.name, focus.original)}</small>}
            {imbues.filter(entry => entry.wielder === movingHero.id).map(entry => <small key={entry.key}>
              {t('Arma imbuída', 'Imbued weapon')} · {displayName(language, imbueSpell(entry.spell)!)}</small>)}
            {board.acted?.heroIds.includes(selectedHero.id) && <small>{canPair(selectedHero.id, 'cast')
              ? t('Espada e feitiçaria · Conjuração disponível', 'Sword & Sorcery · Cast available')
              : canPair(selectedHero.id, 'attack') ? t('Espada e feitiçaria · Ataque disponível', 'Sword & Sorcery · Attack available')
              : t('Ação já usada nesta rodada.', 'Action used this round.')}</small>}
            {activeForm && <details className="solo-guide-details">
              <summary>{t(activeForm.profile.name, activeForm.profile.original)} · {t('Ações da fera', 'Beast actions')}</summary>
              <GmCreatureActions profileId={activeForm.profile.id} />
            </details>}
            {activeForm && (['gas', 'frost'] as const).flatMap(kind => {
              const action = beastAreaAction(board, { actor: selectedHero.id, kind })
              if (!action) return []
              const recharge = beastRecharge(movingHero.beastRecharges, movingHero.form, action.weapon)
              return [<button key={kind} type="button" className="gm-button"
                disabled={!!recharge || !actionAvailable(selectedHero.id, 'attack') || saving || kind === 'frost' && movingHero.conditionIds?.includes('berserk')}
                onClick={() => { setBeastDraft({ actor: selectedHero.id, kind, chosen: [] }); reveal(inspectorSection.current) }}>
                  {t(...action.names)}{recharge && ' · ' + t('Recarga', 'Recharge') + ' Cd' + recharge.die}
                </button>]
            })}
            {movingHero.beastRecharges?.flatMap(recharge => {
              const weapon = combatWeaponOptions(board, selectedHero.id, movingHero, movement).find(option => option.id === recharge.weapon)
              return weapon ? [<small key={recharge.weapon}>{t(...weapon.name)} · {t('Recarga', 'Recharge')} Cd{recharge.die}</small>] : []
            })}
            {activeForm && firstTarget && combatWeaponOptions(board, selectedHero.id, movingHero, movement).length > 0 && <button type="button"
              className="gm-button" disabled={!actionAvailable(selectedHero.id, 'attack') || saving} onClick={() => openAttack(selectedHero.id)}>
              <Swords size={16} aria-hidden="true" />{t('Atacar como fera', 'Attack as a Beast')}</button>}
            {activeForm && movingHero.form?.continual && <button type="button" className="gm-button" disabled={saving || !protagonistsTurn}
              onClick={() => void saveMovement({ type: 'endPolymorph', actor: selectedHero.id })}>{t('Voltar à forma original', 'Return to original form')}</button>}
            {caster && !activeForm && caster.sheet.spells.some(({ entry }) => entry.id === 'polymorph') && protagonistsTurn && <button type="button" className="gm-button"
              disabled={!actionAvailable(selectedHero.id, 'cast')} onClick={() => openCast(selectedHero.id, 'polymorph')}>
              <PawPrint size={16} aria-hidden="true" />{t('Mudar de forma', 'Change form')}</button>}
            {caster && !activeForm && protagonistsTurn && <button type="button" className="gm-button"
              disabled={!actionAvailable(selectedHero.id, 'cast')}
              onClick={() => openCast(selectedHero.id)}><Sparkles size={16} aria-hidden="true" />{t('Escolher feitiço', 'Choose spell')}</button>}
            {caster && !activeForm && <button type="button" className="gm-button" disabled={!canOpenImbue(selectedHero.id)}
              onClick={() => chooseImbueActor(selectedHero.id)}><WandSparkles size={16} aria-hidden="true" />{t('Imbuir arma', 'Imbue weapon')}</button>}
            {movingHero.equipment && !activeForm && <button type="button" className="gm-button"
              disabled={!gearSpending(selectedHero.id).action && !gearSpending(selectedHero.id).move}
              onClick={() => chooseGearActor(selectedHero.id)}><Hand size={16} aria-hidden="true" />{t('Trocar equipamento', 'Change equipment')}</button>}
            {!activeForm && !!selectedSheet?.formulas.length && <button type="button" className="gm-button"
              disabled={!selectedItemSpending?.action && !selectedItemSpending?.move}
              onClick={() => chooseItemUse({ actor: selectedHero.id, use: 'craft' })}>
              <FlaskConical size={16} aria-hidden="true" />{t('Fabricar fórmula', 'Craft formula')}</button>}
            {!activeForm && !!(selectedSheet && movingHero.battleItems && usableRemedies(selectedSheet, movingHero.battleItems).length) && <button type="button" className="gm-button"
              disabled={!selectedItemSpending?.action && !selectedItemSpending?.move}
              onClick={() => chooseItemUse({ actor: selectedHero.id, use: 'drink' })}>
              <FlaskConical size={16} aria-hidden="true" />{t('Beber poção', 'Drink potion')}</button>}
            {selectedSheet && movingHero.battleItems && manaPotionNeedsRest(selectedSheet, movingHero.battleItems) && <small>
              {t('Para usar outra poção de Mana, recupere Mana com um Descanso.', 'Regain Mana from a Rest before using another Mana potion.')}</small>}
            {movingHero.conditionIds?.includes('burning') && <button type="button" className="gm-button"
              disabled={saving || !gearSpending(selectedHero.id).action}
              onClick={() => void saveMovement({ type: 'combatUse', key: 'use-' + crypto.randomUUID(), actor: selectedHero.id,
                round, cost: 'action', use: 'extinguish', item: 'burning' })}>{t('Apagar chamas', 'Put out the flames')}</button>}
          </section>}
          {!attackerChoice && enemy && <section className="gm-panel solo-selected-enemy" aria-label={t('Participante selecionado', 'Selected participant')}>
            <GmTabs id={inspectorId} label={t('Área da criatura', 'Creature view')} value={enemyView} onChange={setEnemyView}
              tabs={loneDuelist === undefined
                ? [['tactical', t('Tático', 'Tactical')], ['profile', t('Perfil', 'Profile')], ['manage', t('Gerenciar', 'Manage')]]
                : [['tactical', t('Tático', 'Tactical')], ['profile', t('Perfil', 'Profile')]]} />
            <div className="solo-enemy-panel" role="tabpanel" id={`${inspectorId}-panel`} aria-labelledby={`${inspectorId}-tab-${enemyView}`}>
              <div ref={setEnemyHost} />
              {enemyView === 'tactical' && grip && <small>{t('Contém', 'Holding')} · {castTargetName(board, grip.victim, members.map(member => member.hero?.name ?? ''))}
                {dragCost === 2 && ' · ' + t('Arrasto custa o dobro do Movimento', 'Dragging costs double Movement')}</small>}
              {enemyView === 'tactical' && marker && grippingCreatures(board, marker.id, movement).map(source => {
                const contest = grappleContestSelection(board, source, enemy.id)
                if (contest && enemy.kind !== 'npc') return null
                return <button key={source.id} type="button" className="gm-button"
                  disabled={saving || !protagonistsTurn || !activeEnemy(enemy) || enemy.conditions.includes('berserk') || board.acted?.enemyIds.includes(enemy.id)
                    || !!mesmerOrderFor(board, mesmerOrders, marker)}
                  onClick={() => contest ? void startAttack(contest) : void saveMovement({ type: 'creatureGripEscape', token: marker.id, source: source.id, round })}>
                  {t('Escapar de', 'Escape from')} {source.name} · {t('Ação', 'Action')}</button>
              })}
              {charmerNames.length > 0 && <small>{t('Enfeitiçado por', 'Charmed by')} · {charmerNames.join(', ')}</small>}
              {fearNames.length > 0 && <small>{t('Amedrontado por', 'Frightened by')} · {fearNames.join(', ')}</small>}
              {immunities.size > 0 && <small>{t('Imunidades temporárias', 'Temporary immunities')} · {Array.from(immunities, id =>
                t(statusRules[id].pt.name, statusRules[id].en.name)).join(', ')}</small>}
            </div>
          </section>}
          {sleeper && !actionOpen && <section className="solo-card" aria-label={t('Acordar do sono', 'Wake from sleep')}>
            <h4>{t('Acordar do sono', 'Wake from sleep')}</h4>
            {canWake.length ? canWake.map(hero => <button key={hero.id} type="button" className="gm-button" disabled={saving}
              onClick={() => void saveMovement({ type: 'wakeSleeper', actor: hero.id, target: sleeper.id })}>
              {hero.name} · {t('Acordar (Ação)', 'Wake (Action)')}</button>)
              : <small>{t('É preciso estar ao lado e ter uma Ação disponível.', 'Requires an adjacent character with an available Action.')}</small>}
          </section>}
          {webTarget && !attackerChoice && <WebControls key={webTarget.id} board={board} movement={movement}
            target={webTarget} heroes={members.map(member => member.hero)} available={id => actionAvailable(id, 'attack')} saving={saving} send={saveMovement} />}
          {heldObject && heldObject.length > 0 && <section className="solo-card" aria-label={t('Objeto imobilizado', 'Secured object')}>
            <h4>{marker?.name || t('Objeto', 'Object')} · {t('Imobilizar', 'Hold')}</h4>
            {heldObject.map(hold => {
              const source = focused.find(({ effect }) => effect.key === hold.duration.focus)
              const dazed = !!source?.hero.conditionIds?.includes('dazed')
              return source ? <button className="button" type="button" key={hold.duration.key}
                disabled={!protagonistsTurn || saving || !canFight(source.hero) || dazed && board.acted?.heroIds.includes(source.effect.plan.actor)}
                onClick={async () => {
                  setSaving(true)
                  try { await startCast({ key: source.effect.key, damage: 0, spendLuck: false, action: dazed, object: hold.token }) }
                  finally { setSaving(false) }
                }}>
                {t('Tentar manipular', 'Attempt to manipulate')} · {source.hero.name}
              </button> : <p key={hold.duration.key}>{t('Fixado até o fim da rodada', 'Secured until the end of round')}
                {' '}{hold.duration.lastRound ?? hold.duration.round}</p>
            })}
          </section>}
          {!enemy && movementPanel}
          {!!attacks?.length && <details className="solo-inline-guide solo-last-action">
            <summary>{t('Última ação registrada', 'Last recorded action')}</summary>
            <p>{t(...attacks.at(-1)!.text)}</p>
          </details>}
        </>)}
      </aside>
      <aside className="solo-tactical-participants" ref={rosterSection} tabIndex={-1} inert={!!(attack || spellCast || beastArea || castDraft || beastDraft || conclusion)}
        aria-label={t('Participantes do combate', 'Combat participants')}>
          <section className="gm-panel" aria-label={t('Companhia no combate', 'Company in combat')}>
            <div className="gm-panel-heading"><h2><Users size={17} aria-hidden="true" />{t('Companhia', 'Company')}</h2></div>
            <ul className="solo-tactical-party">
              {heroes.map(hero => {
                const member = members[hero.id - 1]!
                const link = { type: 'hero' as const, id: hero.id }
                const placed = !!linkedToken(board, link)
                const selected = marker?.heroId === hero.id
                const name = (placed ? t('Selecionar ', 'Select ') : t('Posicionar ', 'Place ')) + hero.name
                const gearCost = gearSpending(hero.id)
                return <li key={hero.id} data-selected={selected}>
                  <div className="gm-roster-card-heading">
                    <button className="gm-enemy-title" type="button" aria-label={name} title={name} aria-pressed={selected}
                      aria-controls={`${inspectorId}-actions`} onClick={() => selectForMap(link)}>
                      <GmAvatar {...hero} />{hero.name}</button>
                    <GmPresence placed={placed} />
                  </div>
                  <div className="solo-participant-actions">
                    {hero.hp !== null && <span className="solo-participant-hp">{hero.hp}/{hero.maxHp} {t('PV', 'HP')}</span>}
                    <GmActedButton acted={board.acted?.heroIds.includes(hero.id) ?? false}
                      disabled={!!opposition?.turn || swiftOpening || actorOwesFocus(hero.id) || heroControlled(hero.id) || movementSpentAction(board, movement, hero.id)}
                      onToggle={() => edit(current => toggleGmActed(current, 'heroIds', hero.id))} />
                    {firstTarget && !!member.hero?.weapons?.length && actionAvailable(hero.id, 'attack') && <button className="gm-button" type="button"
                      aria-label={t('Atacar com ', 'Attack with ') + hero.name} title={t('Atacar', 'Attack')}
                      onClick={() => openAttack(hero.id)}><Swords size={15} aria-hidden="true" /></button>}
                    {member.hero?.casting && !attackerChoice && !selected && actionAvailable(hero.id, 'cast') && <button className="gm-button" type="button"
                      aria-label={t('Conjurar com ', 'Cast with ') + hero.name} title={t('Conjurar', 'Cast')}
                      onClick={() => openCast(hero.id)}><Sparkles size={15} aria-hidden="true" /></button>}
                    {member.hero?.equipment && <button className="gm-button" type="button"
                      aria-label={t('Trocar equipamento de ', 'Change equipment for ') + hero.name}
                      disabled={!gearCost.action && !gearCost.move} title={t('Trocar equipamento', 'Change equipment')}
                      onClick={() => chooseGearActor(hero.id)}><Hand size={15} aria-hidden="true" /></button>}
                    {member.hero?.casting && <button className="gm-button" type="button" disabled={!canOpenImbue(hero.id)}
                      aria-label={t('Imbuir arma com ', 'Imbue weapon with ') + hero.name} title={t('Imbuir arma', 'Imbue weapon')}
                      onClick={() => chooseImbueActor(hero.id)}><WandSparkles size={15} aria-hidden="true" /></button>}
                    {withdrawalOptions?.includes(hero.id) && canFight(member.hero) && <button className="gm-button" type="button"
                      disabled={saving || mustResolve} onClick={() => void send({ type: 'banditWithdraw', actor: hero.id })}>
                      {t('Sair pela borda', 'Withdraw at the edge')}
                    </button>}
                    {member.hero && <button className="gm-button" type="button" aria-label={t('Abrir ficha de ', 'Open sheet for ') + hero.name}
                      title={t('Abrir ficha', 'Open sheet')} onClick={() => onInspectHero(member.id)}><UserRound size={15} aria-hidden="true" /></button>}
                  </div>
                </li>
              })}
            </ul>
          </section>
          <GmEnemies encounter={board} edit={edit} selected={enemyFocus} fixedRoster={loneDuelist !== undefined} quickHealth armorBonus={id => Number(warded.enemies.has(id))}
            inspectorHost={enemyHost} inspectorOpen={!actionOpen && !!enemy} inspectorView={enemyView}
            inspectorId={`${inspectorId}-actions`} tacticalPreview={movementPanel}
            onSelect={openEnemy} onPlace={id => selectForMap({ type: 'creature', id })} onMorale={() => setMorale(true)}
            onActedChange={id => {
              if (opposition?.turn?.incoming) return
              if (opposition?.turn) void persist(toggleGmActed(board, 'enemyIds', id), { ...opposition, turn: { ...opposition.turn, manual: true } })
              else edit(current => toggleGmActed(current, 'enemyIds', id))
            }} />
          {(suggestion.guest || board.enemies.some(item => item.kind === 'npc')) && <GmEnemies npc encounter={board} edit={edit} selected={enemyFocus} quickHealth armorBonus={id => Number(warded.enemies.has(id))}
            inspectorHost={enemyHost} inspectorOpen={!actionOpen && !!enemy} inspectorView={enemyView}
            inspectorId={`${inspectorId}-actions`} tacticalPreview={movementPanel}
            onSelect={openEnemy} onPlace={id => selectForMap({ type: 'creature', id })} onMorale={() => setMorale(true)} />}
      </aside>
    </div>
    {gearActor !== undefined && gearChoices && <CombatGear key={gearActor + '-' + round} actor={gearActor} choices={gearChoices} round={round}
      {...gearSpending(gearActor)} send={send} close={() => chooseGearActor(undefined)} />}
    {itemUse && itemChoices && <SoloCombatUse key={itemUse.actor + '-' + round + '-' + itemUse.use}
      actor={itemUse.actor} choices={itemChoices} round={round} use={itemUse.use}
      {...itemSpending(itemUse.actor, deriveCharacter(itemChoices))} send={send} close={() => chooseItemUse(undefined)} />}
    {imbueActor !== undefined && preparing?.casting && wielders && <ImbueSetup key={imbueActor + '-' + round}
      caster={{ ...preparing, casting: preparing.casting }} previous={preparedByActor} choices={wielders} round={round}
      action={actionAvailable(imbueActor, 'cast')} move={gearSpending(imbueActor).move} send={send} close={() => chooseImbueActor(undefined)} />}
    <PlayDialog title={t('Moral e comportamento', 'Morale and behavior')} open={morale} onClose={() => setMorale(false)}>
      {moraleRule?.paragraphs.map(([pt, en]) => <p key={en}>{t(pt, en)}</p>)}
    </PlayDialog>
  </section>
}

