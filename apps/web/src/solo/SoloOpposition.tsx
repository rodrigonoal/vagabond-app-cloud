import { useContext, useEffect, useRef, useState } from 'react'
import { MistCheckContext, VapourCheckContext } from './CheckDice'
import { Dices, Flag, MoveRight, Shield, Sparkles, Swords } from 'lucide-react'
import { gmLimits, linkedToken } from '@vagabond/domain/gm-table'
import type { GmEncounter, GmEnemy } from '@vagabond/domain/gm-table'
import { useLanguage, useT } from '../sheet/language'
import { attackSkillName, grappleContestSelection } from './hero-attack'
import { validBullyGrip } from './bully'
import type { Command, EncounterEnding } from './engine'
import type { CombatMovement } from './combat-movement'
import { namedDragonColor } from './dragon-breath'
import type { DragonColor } from './dragon-breath'
import type { HeroAttackActions, HeroLink } from './PlayArea'
import { actEnemy, activeEnemy, canFight, canParrySpell, defenseCircumstances, defenseMode, defenseResult, effectiveDefenseArmor, finishCriticalAction, finishDefense, guardChoices, incomingCombatant, initialOpposition, isCombatant, isCommandingEnemy, nextMorale,
  breathDamage, dragonBreathAction, oppositionTargets, planEnemy, rechargeWeb, resolveDragonBreath, resolveMorale, resolveWallRetaliation, rollDefense, spellParryTargets, swiftEnemy, swiftTurnDue, wallRetaliation, webRecharge } from './opposition'
import type { CombatEffect, DefenseChoice, GuardChoice, IncomingAttack, Opposition, SpellParryCommand } from './opposition'
import type { SpellSpeed } from './spell-movement'
import type { HeroSpellCondition } from './spell-effects'
import type { WeaponImbue } from './weapon-imbue'
import { WardReactionControls, WardReactionResult } from './WardReactionControls'
import type { wardReactionChoices, WardReactionCommand } from './ward-reaction'
import { burnTurnDue, enemyTurnBurnDice } from './combat-burning'
import type { BurnedTurns, HeroBurnResult } from './combat-burning'
import { mesmerOrderFor } from './mesmer'
import type { MesmerOrder } from './mesmer'
import type { ObjectHold } from './spell-effects'
import { MesmerControls } from './MesmerControls'

type Props = {
  board: GmEncounter; movement?: CombatMovement; state?: Opposition; heroes: readonly (HeroLink | undefined)[]; saving: boolean; focusPending?: boolean; dragonBreath?: DragonColor; enemiesHindered?: boolean; wallDefenders?: readonly string[]
  imbues: readonly WeaponImbue[]; mesmerOrders?: readonly MesmerOrder[]; mesmerAttack?: (actor: number) => void; objectHolds?: readonly ObjectHold[]
  protectedEnemies?: ReadonlySet<number>
  startAttack: HeroAttackActions['startAttack']
  spellSpeeds?: readonly SpellSpeed[]
  spellHeroConditions?: readonly HeroSpellCondition[]
  wardOptions: ReturnType<typeof wardReactionChoices>
  save: (board: GmEncounter, opposition: Opposition, effect?: CombatEffect) => Promise<boolean>
  record: (ending: EncounterEnding) => void; inspect: (id: string) => void
  reactAttack?: () => void; reactCast?: () => void
  turnBurns?: BurnedTurns; burnReview?: HeroBurnResult; heroBurnActor: number; send: (action: Command) => Promise<boolean>
}
export function SoloOpposition({ board, movement, state = initialOpposition, heroes, imbues, saving, focusPending, dragonBreath, enemiesHindered, wallDefenders = [], save, record, inspect, startAttack, reactAttack, reactCast, turnBurns, burnReview, heroBurnActor, send, protectedEnemies, spellSpeeds, spellHeroConditions, wardOptions, mesmerOrders, mesmerAttack, objectHolds }: Props) {
  const t = useT()
  const turn = state.turn
  const round = board.time.round
  const targets = oppositionTargets(board, heroes, true)
  const group = board.enemies.filter(isCombatant)
  const enemyBurn = (enemy: GmEnemy) => burnTurnDue(turnBurns, round, 'enemies', enemy.id) && !!enemyTurnBurnDice(board, movement, enemy).length
  const remaining = board.enemies.filter(item => (activeEnemy(item) || enemyBurn(item)) && !board.acted?.enemyIds.includes(item.id)
    && (isCombatant(item) || mesmerOrderFor(board, mesmerOrders, linkedToken(board, { id: item.id, type: 'creature' }))?.control))
  const enemy = remaining.filter(item => !turn?.swift || swiftEnemy(item))
    .sort((a, b) => Number(isCommandingEnemy(b) || b.profileId === 'frost-hound-leader')
      - Number(isCommandingEnemy(a) || a.profileId === 'frost-hound-leader') || a.id - b.id)[0]
  const morale = turn && nextMorale(board, state, group, !enemy && !turn.swift)
  const ready = board.heroIds.length > 0 && board.heroIds.every(id =>
    !canFight(heroes[id - 1]) || !!linkedToken(board, { type: 'hero', id }))
  const activeHeroes = targets.filter(target => canFight(target.hero))
  const actedCount = activeHeroes.filter(({ id }) => board.acted?.heroIds.includes(id)).length
  const allActed = actedCount === activeHeroes.length
  const reaction = turn?.reaction
  const reactingHero = reaction === undefined ? undefined : heroes[reaction - 1]
  const incoming = reaction ? undefined : turn?.incoming
  const target = incoming && heroes[incoming.hero - 1]
  const attacker = incoming && incomingCombatant(board, incoming)
  const last = state.log.at(-1)
  const title = useRef<HTMLHeadingElement>(null)
  const stage = incoming?.id ?? (reaction ? 'reaction' : turn ? 'opposition' : 'hero')
  const previous = useRef(stage)
  useEffect(() => {
    if (previous.current !== stage) title.current?.focus({ preventScroll: true })
    previous.current = stage
  }, [stage])
  const ending = state.routed || group.every(item => item.hp === 0) ? 'victory' : board.heroIds.length > 0
    && board.heroIds.every(id => heroes[id - 1]?.hp === 0) ? 'defeat' : undefined
  const burnEnemy = !!(turn && !reaction && !morale && !incoming && enemy && enemyBurn(enemy))
  const heroOrder = !turn && activeHeroes.find(({ token }) => mesmerOrderFor(board, mesmerOrders, token))
  const enemyMarker = enemy && linkedToken(board, { id: enemy.id, type: 'creature' })
  const enemyOrder = turn && !reaction && !morale && !incoming && !burnEnemy && mesmerOrderFor(board, mesmerOrders, enemyMarker)
  const dragonColor = dragonBreath ?? (enemy && namedDragonColor(enemy))
  const dragonAction = !burnEnemy && dragonColor && turn && !reaction && !morale && !incoming && enemy
    ? dragonBreathAction(board, state, enemy, targets, movement, dragonColor, spellSpeeds) : undefined
  const breath = enemyOrder && dragonAction?.kind !== 'recharge' ? undefined : dragonAction
  const web = !burnEnemy && turn && !reaction && !morale && !incoming && !breath && enemy && webRecharge(board, state, enemy)
  const plan = !enemyOrder && !burnEnemy && turn && !reaction && !morale && !incoming && !breath && !web && enemy
    ? planEnemy(board, enemy, targets, movement, !!dragonColor, turn.positioned?.includes(enemy.id), state, spellSpeeds) : undefined
  const contest = enemy && plan && plan.kind === 'contest-grip' ? grappleContestSelection(board, plan.source, enemy.id) : undefined
  const defenderStrike = turn && enemy && plan && (plan.kind === 'move' || plan.kind === 'manual')
    ? wallRetaliation(board, enemy, wallDefenders, !!turn.positioned?.includes(enemy.id), movement, spellSpeeds) : undefined
  const startSwift = ready && !!targets.length && swiftTurnDue(board, state)
  const automatic = burnReview ? 'applyHeroBurn' : ending || reaction || incoming ? undefined : startSwift ? 'startSwift' : !turn
    ? ready && heroBurnActor ? 'startHeroBurn' : undefined : morale ? 'morale' : burnEnemy ? 'burnEnemy'
      : breath && dragonColor === 'black' ? 'breath' : web ? 'web' : defenderStrike ? 'defender' : plan && plan.kind !== 'manual' && plan.kind !== 'contest-grip' ? plan.kind : turn.swift && !enemy ? 'finishSwift' : undefined
  const autoStep = automatic && [round, automatic, heroBurnActor, enemy?.id, state.log.length, state.checked.length].join('/')
  const lastAttempt = useRef<string | undefined>(undefined)
  const [failedStep, setFailedStep] = useState<string>()
  const resolveAutomatic = async () => {
    if (automatic === 'applyHeroBurn' && burnReview) return send({ type: 'burnHeroApply', key: burnReview.key })
    if (automatic === 'startHeroBurn') return send({ type: 'burnHeroTurn', actor: heroBurnActor, round, key: 'burn-' + crypto.randomUUID() })
    if (automatic === 'burnEnemy' && enemy) return send({ type: 'burnEnemyTurn', actor: enemy.id, round })
    if (automatic === 'startSwift') return save(board, { ...state, swiftRound: round, turn: { round, damage: 0, swift: true } })
    if (automatic === 'finishSwift') return save(board, { ...state, turn: undefined })
    if (morale) return save(board, resolveMorale(board, state, morale))
    if (enemy && breath && automatic === 'breath') {
      const next = resolveDragonBreath(board, state, enemy, breath, crypto.randomUUID())
      return save(next.board, next.opposition)
    }
    if (enemy && web) return save(board, rechargeWeb(board, state, enemy))
    if (enemy && defenderStrike) {
      const next = resolveWallRetaliation(board, state, enemy, defenderStrike, protectedEnemies, movement)
      return save(next.board, next.opposition)
    }
    if (enemy && plan && plan.kind !== 'manual' && plan.kind !== 'contest-grip') {
      const next = actEnemy(board, state, enemy, plan, crypto.randomUUID(), movement, enemiesHindered)
      return save(next.board, next.opposition)
    }
    return false
  }
  useEffect(() => {
    if (!autoStep) {
      lastAttempt.current = undefined
      return
    }
    if (saving || lastAttempt.current === autoStep) return
    const timeout = window.setTimeout(() => {
      lastAttempt.current = autoStep
      void resolveAutomatic().then(success => { if (!success) setFailedStep(autoStep) }, () => setFailedStep(autoStep))
    }, 150)
    return () => window.clearTimeout(timeout)
  })
  if (!group.length) return null
  return <section className="solo-opposition" aria-label={t('Turnos e Resistências', 'Turns and saves')}>
    <header>
      <span className="solo-opposition-icon">{turn ? <Shield size={20} aria-hidden="true" /> : <Swords size={20} aria-hidden="true" />}</span>
      <div>
        <h4 ref={title} tabIndex={-1}>{turn && !turn.heroDuel ? t('Turno dos inimigos', 'Enemy turn') : t('Turno da companhia', 'Company turn')}</h4>
      </div>
    </header>
    {ending && !incoming && !burnReview ? <div className="solo-opposition-body">
      <p>{state.routed ? t('Os inimigos estão fugindo. Encerre o encontro se a companhia deixar a patrulha partir.',
        'The enemies are fleeing. End the encounter if the company lets them go.')
        : ending === 'victory' ? t('Todos os inimigos caíram. Registre a vitória.', 'All enemies fell. Record the victory.')
          : t('A companhia ficou sem PV. Registre a derrota.', 'The company ran out of HP. Record the defeat.')}</p>
      <button type="button" className="button solo-primary" disabled={saving} onClick={() => record(ending)}>
        <Flag size={16} aria-hidden="true" />{ending === 'victory' ? t('Registrar vitória', 'Record victory') : t('Registrar derrota', 'Record defeat')}
      </button>
    </div> : incoming && target && attacker ? <Defense key={incoming.id} board={board} movement={movement} attack={incoming} enemy={attacker}
      hero={target} saving={saving} inspect={() => inspect(target.id)}
      parryTargets={canParrySpell(incoming, target, imbues) ? spellParryTargets(board, incoming, heroes, movement, spellHeroConditions) : []}
      requestParry={(target, choice) => send({ type: 'spellParry', target, choice })}
      wardOptions={wardOptions} requestWard={send} wardCaster={incoming.ward && heroes[incoming.ward.actor - 1]?.name}
      roll={(mode, useLuck, choice) => save(board, { ...state, turn: { ...turn!, incoming: { ...incoming, roll: rollDefense(incoming, target, mode, useLuck, choice) } } })}
      resolve={choice => {
        const next = finishDefense(board, state, target, choice, targets, undefined, protectedEnemies, movement)
        return save(next.board, next.opposition, next.effect)
      }} />
      : incoming ? <p>{t('Vincule novamente a ficha que precisa fazer a Resistência.', 'Restore the sheet that needs to make the save.')}</p>
      : reaction ? <div className="solo-opposition-body">
        <p>{reactingHero && <><strong>{reactingHero.name}</strong> · </>}{t('O crítico de Resistência concedeu uma ação imediata.',
          'The critical save granted an immediate action.')}</p>
        <div className="solo-actions">
          {reactAttack && <button type="button" className="button solo-primary" disabled={saving} onClick={reactAttack}>
            <Swords size={16} aria-hidden="true" />{t('Atacar', 'Attack')}</button>}
          {reactCast && <button type="button" className="button solo-primary" disabled={saving} onClick={reactCast}>
            <Sparkles size={16} aria-hidden="true" />{t('Conjurar', 'Cast')}</button>}
          {reactingHero && <button type="button" className="button" onClick={() => inspect(reactingHero.id)}>{t('Abrir ficha', 'Open sheet')}</button>}
          <button type="button" className="button" disabled={saving}
            onClick={() => void save(board, finishCriticalAction(state, reaction)!)}>
            {t('Concluir ação do crítico', 'Finish critical action')}</button>
        </div>
      </div> : automatic === 'startHeroBurn' || automatic === 'applyHeroBurn' ? <div className="solo-opposition-body" role="status">
        <p>{heroes[(burnReview?.actor ?? heroBurnActor) - 1]?.name} · {t('Resolvendo Em Chamas', 'Resolving Burning')}</p>
        {failedStep === autoStep && <button type="button" className="text-button" disabled={saving}
          onClick={() => void resolveAutomatic()}>{t('Tentar novamente', 'Retry')}</button>}
      </div> : startSwift ? <p role="status">{t('As criaturas velozes agem primeiro.', 'Swift creatures act first.')}
        {failedStep === autoStep && <button type="button" className="text-button" disabled={saving} onClick={() => void resolveAutomatic()}>{t('Tentar novamente', 'Retry')}</button>}
      </p> : !turn ? <div className="solo-opposition-body">
        <p>{!ready || !targets.length ? t('Posicione no mapa cada personagem capaz de agir.', 'Place every character who can act on the map.')
          : !activeHeroes.length ? t('A companhia está incapacitada. Continue para o turno dos inimigos ou confira os estados nas fichas.',
            'The company is incapacitated. Continue to the enemy turn or review the conditions on the character sheets.')
          : t(`${actedCount} de ${activeHeroes.length} já agiram`, `${actedCount} of ${activeHeroes.length} have acted`)}</p>
        {focusPending && <p role="status">{t('Resolva a Concentração pendente antes de encerrar o turno da companhia.',
          'Resolve pending Focus before ending the company turn.')}</p>}
        {heroOrder && <MesmerControls key={heroOrder.token.id} board={board} movement={movement} speeds={spellSpeeds} heroes={heroes}
          order={mesmerOrderFor(board, mesmerOrders, heroOrder.token)!} marker={heroOrder.token} saving={saving} send={send} objectHolds={objectHolds}
          attack={mesmerAttack && heroOrder.hero.weapons?.length ? () => mesmerAttack(heroOrder.id) : undefined} />}
        {ready && !!targets.length && <button type="button" className="button solo-primary" disabled={saving || focusPending || !!heroBurnActor || !!heroOrder}
          onClick={() => void save(board, { ...state, turn: { round, damage: 0 } })}>
          <MoveRight size={16} aria-hidden="true" />
          {allActed ? t('Resolver turno dos inimigos', 'Resolve enemy turn') : t('Encerrar turno da companhia', 'End company turn')}
        </button>}
      </div> : enemyOrder && enemyMarker && !web && !breath ? <MesmerControls key={enemyMarker.id} board={board} movement={movement}
        speeds={spellSpeeds} heroes={heroes} opposition={state} dragonBreath={dragonBreath} order={enemyOrder} marker={enemyMarker} saving={saving} send={send} objectHolds={objectHolds} />
      : contest && plan && plan.kind === 'contest-grip' && enemy ? <div className="solo-opposition-body">
        <p>{enemy.name} · {t('Gasta a Ação para tentar se soltar.', 'Spends its Action to try to escape.')}</p>
        <button type="button" className="button solo-primary" disabled={saving} onClick={() => void startAttack(contest)}>
          <Dices size={16} aria-hidden="true" />{t('Rolar para manter o agarrão', 'Roll to maintain the grapple')}</button>
      </div> : autoStep ? <div className="solo-opposition-body" role="status">
        <p>{automatic === 'finishSwift' ? t('As criaturas velozes terminaram. A companhia joga agora.', 'The Swift creatures have finished. The company acts now.')
          : automatic === 'morale' ? t('Testando a Moral da oposição.', 'Checking enemy Morale.')
          : automatic === 'burnEnemy' ? (enemy?.name ?? '') + ' · ' + t('Resolvendo Em Chamas', 'Resolving Burning')
          : automatic === 'breath' && breath ? (enemy?.name ?? '') + ' · ' + (breath.kind === 'prepare'
            ? t('Prepara o sopro ácido', 'Prepares acid breath') : breath.kind === 'release'
              ? t('Exala ácido', 'Breathes acid') : t('Testa a recarga do sopro', 'Checks breath recharge'))
          : automatic === 'web' ? t('A aranha testa a recarga da teia.', 'The spider checks its web recharge.')
            : automatic === 'defender' ? t('Um atacante enfrenta um guerreiro da muralha.', 'An attacker engages a wall warrior.')
            : plan && plan.kind === 'strike' ? (enemy?.name ?? '') + ' · ' + t(...plan.strike.action)
              : t('A oposição se move no mapa.', 'The enemies move on the map.')}</p>
        {failedStep === autoStep && <button type="button" className="button solo-primary" disabled={saving} onClick={() => {
          void resolveAutomatic().then(success => { if (success) setFailedStep(undefined) })
        }}>{t('Tentar registrar a ação novamente', 'Retry recording the action')}</button>}
      </div> : enemy && breath ? <div className="solo-opposition-body">
        <p><strong>{enemy.name}</strong> · {breath.kind === 'recharge' ? t('Recarga do sopro', 'Breath recharge')
          : breath.kind === 'prepare' ? t('Prepara o sopro', 'Prepares to breathe') : t('Sopro de fogo', 'Fire breath')}</p>
        <p>{breath.kind === 'recharge' ? t('Role a recarga antes de escolher a ação do dragão.', 'Roll recharge before the dragon acts.')
          : breath.kind === 'prepare' ? t('O dragão exala no próximo turno dele. A companhia pode se mover antes do ataque.',
            'The dragon exhales on its next turn. The company can move before the attack.')
            : breath.targets.length ? breath.targets.map(id => heroes[id - 1]?.name).filter(Boolean).join(', ')
              : t('Nenhum integrante no alcance do cone.', 'No company member in range of the cone.')}</p>
        <button type="button" className="button solo-primary" disabled={saving} onClick={() => {
          const next = resolveDragonBreath(board, state, enemy, breath, crypto.randomUUID())
          void save(next.board, next.opposition)
        }}><Dices size={16} aria-hidden="true" />{breath.kind === 'recharge' ? t('Rolar recarga', 'Roll recharge') + ' · Cd' + breath.sides
          : breath.kind === 'prepare' ? t('Registrar preparo do sopro', 'Record breath preparation') : t('Exalar fogo · 2d6', 'Breathe fire · 2d6')}</button>
      </div> : enemy && plan && plan.kind === 'manual' ? <div className="solo-opposition-body">
        <p><strong>{enemy.name}</strong></p>
        <p>{t('Consulte as ações deste perfil no Bestiário, resolva pelo tabuleiro e marque a ação realizada. O painel retoma a sequência.',
          'Check this profile’s actions in the Bestiary, resolve them on the board, then mark the action as played. The panel resumes the sequence.')}</p>
      </div> : <div className="solo-opposition-body">
        <p>{t('Todos os inimigos terminaram. Comece a próxima rodada pela companhia.',
          'All enemies are done. The company starts the next round.')}</p>
        <button type="button" className="button solo-primary" disabled={saving || round >= gmLimits.number}
          onClick={() => void save({ ...board, time: { ...board.time, round: round + 1 }, acted: undefined }, { ...state, turn: undefined })}>
          <MoveRight size={16} aria-hidden="true" />{t('Começar próxima rodada', 'Start next round')}
        </button>
      </div>}
    {last && <p className="solo-opposition-last" role="status">{t(...last.text)}</p>}
    {!!state.log.length && <details className="solo-guide-details">
      <summary>{t('Histórico do combate', 'Combat history')}</summary>
      <ol>{state.log.slice().reverse().map(({ round, text }, index) => <li key={state.log.length - index}>
        {t('Rodada', 'Round')} {round} · {t(...text)}
      </li>)}</ol>
    </details>}
  </section>
}

function Defense({ board, movement, attack, enemy, hero, saving, inspect, parryTargets, requestParry, roll, resolve, wardOptions, requestWard, wardCaster }: {
  board: GmEncounter; movement?: CombatMovement; attack: IncomingAttack; enemy: GmEnemy; hero: HeroLink; saving: boolean; inspect: () => void
  parryTargets: ReturnType<typeof spellParryTargets>
  requestParry: (target: number, choice: SpellParryCommand['choice']) => Promise<boolean>
  wardOptions: ReturnType<typeof wardReactionChoices>; requestWard: (command: WardReactionCommand) => Promise<boolean>; wardCaster?: string
  roll: (mode: 'normal' | 'favor' | 'hinder', useLuck: boolean, choice?: GuardChoice) => Promise<boolean>
  resolve: (choice: DefenseChoice) => Promise<boolean>
}) {
  const t = useT()
  const languageIndex = useLanguage() === 'en' ? 1 : 0
  const web = attack.strike.special === 'web'
  const fortitude = attack.strike.special === 'venom'
  const tongue = attack.strike.special === 'frog-tongue'
  const autoFail = attack.automaticBite || !fortitude && !canFight(hero)
  const emergence = attack.strike.special === 'maw-emergence'
  const sharedDamage = breathDamage(attack)
  const firebolt = attack.strike.spell === 'firebolt'
  const options = sharedDamage || web || tongue || autoFail || fortitude || emergence || firebolt ? [] : guardChoices(hero, board, attack.hero, movement)
  const [guardIndex, setGuard] = useState(-1)
  const [redirect, setRedirect] = useState(0)
  const selected = parryTargets.find(target => target.token === redirect)
  const parry = attack.parry
  const submit = (choice: SpellParryCommand['choice']) => selected ? requestParry(selected.token, choice) : resolve(choice)
  const choice = options[guardIndex]
  const guard = attack.roll?.guard
  const [modifier, setModifier] = useState<'normal' | 'favor' | 'hinder'>('normal')
  const [useLuck, setUseLuck] = useState(false)
  const output = useRef<HTMLParagraphElement>(null)
  const previous = useRef(attack.roll)
  useEffect(() => {
    if (!previous.current && attack.roll) output.current?.focus()
    previous.current = attack.roll
  }, [attack.roll])
  const mist = useContext(MistCheckContext)(hero.id) && Boolean(choice)
  const vapours = useContext(VapourCheckContext)(hero.id) && Boolean(choice)
  const circumstances = defenseCircumstances(attack, hero, enemy, !!choice)
  const mode = defenseMode(circumstances - Number(mist) - Number(vapours), modifier, useLuck, !fortitude && !choice && ['halfling', 'goblin'].includes(hero.ancestry ?? ''))
  const result = attack.roll && defenseResult(attack)
  const difficulty = attack.roll?.difficulty ?? choice?.skill.difficulty ?? hero.saves?.[fortitude ? 'fortitude' : 'reflex']
  const takeHighest = !autoFail && !fortitude && !choice && hero.heroClass === 'dancer'
  const dice = (takeHighest ? '2d20' : 'd20') + (mode === 'favor' ? ' + d6' : mode === 'hinder' ? ' − d6' : '')
  const availableLuck = (attack.roll?.luck ?? hero.luck ?? 0) - Number(!!attack.roll?.usedLuck)
  const lethal = !!(attack.roll && result && result.damage >= attack.roll.hp)
  const guardedCritical = result?.critical && guard && defenseResult(attack, true)
  const skillName = guard ? guard.skill[languageIndex] : choice ? attackSkillName(choice.skill.id)[languageIndex] : fortitude ? t('Fortitude', 'Endure') : t('Reflexo', 'Reflex')
  const baseDamage = attack.strike.sides === 1 ? String(attack.strike.count + (attack.strike.fixedBonus ?? 0))
    : (attack.strike.count > 1 ? attack.strike.count : '') + 'd' + attack.strike.sides
      + (attack.strike.fixedBonus ? (attack.strike.fixedBonus > 0 ? ' + ' : ' − ') + Math.abs(attack.strike.fixedBonus) : '')
  const adjustment = attack.strike.adjustment + (attack.strike.fixedBonus ?? 0) + Number(!!(result?.freezingBite || result?.frenziedBite))
  const damageDefense = attack.roll?.damageDefense
  return <div className="solo-opposition-body solo-defense">
    <p><strong>{enemy.name} → {hero.name}</strong> · {t(...attack.strike.action)}</p>
    <p>{skillName} {difficulty ?? '—'}{!emergence && ' · ' + t('Armadura', 'Armor') + ' ' + (attack.roll?.armor ?? effectiveDefenseArmor(attack, hero))}
      {vapours && !attack.roll && ' · ' + t('Desvantagem pelos vapores da mina', 'Hinder from mine fumes')}
      {mist && !attack.roll && ' · ' + t('Desvantagem pela Névoa', 'Hinder from Mist')}
      {!attack.roll && circumstances < 0 && ' · ' + t('O ataque impõe Desvantagem', 'The attack imposes Hinder')}
      {!attack.roll && circumstances > 0 && ' · ' + t('A situação dá Vantagem', 'The situation grants Favor')}</p>
    {!attack.roll ? <>
      {!!options.length && <label className="field">{t('Como se defender?', 'How will you defend?')}
        <select value={guardIndex} onChange={event => setGuard(Number(event.currentTarget.value))}>
          <option value={-1}>{t('Reflexo', 'Reflex')}</option>
          {options.map(({ weapon, skill }, index) => <option key={weapon.id + '-' + skill.id} value={index}>
            {t('Defesa', 'Defense')} · {weapon.name[languageIndex]} · {attackSkillName(skill.id)[languageIndex]} {skill.difficulty}
          </option>)}
        </select>
      </label>}
      <p>{attack.automaticBite ? t('A mordida acerta automaticamente enquanto o crocodilo segura o alvo.', 'The bite hits automatically while the crocodile holds its target.')
        : tongue ? t('Na falha, você fica Contido pela língua e é puxado para perto do sapo.', 'On a failure, the tongue restrains you and pulls you close to the frog.')
        : emergence ? t('Na falha, você fica Caído.', 'On a failure, you fall Prone.') : web ? t('Em êxito, você escapa da teia. Na falha, fica Contido pela teia (4 PV, Armadura 1).',
        'On success, avoid the web. On failure, become Restrained by the web (4 HP, Armor 1).') : <>
        {choice ? t('Em êxito, reduza o dano pelo maior dado de Defesa, além da Armadura. Dano do ataque ',
        'On success, Armor and the highest Defense die reduce the damage. Incoming damage ')
        : sharedDamage ? t('Em êxito, sofra metade do dano antes da Armadura. Na falha, fica Em Chamas (Cd4). Dano do sopro ',
          'On success, take half damage before Armor. On failure, take Burning (Cd4). Breath damage ')
          : t('Com êxito, você evita o ataque. Se falhar, a Mesa rola ', 'Pass to avoid the attack. On a failure, the table rolls ')}
        {sharedDamage ? sharedDamage.join(' + ') : baseDamage}
        {(attack.strike.special === 'frost-rat' || attack.strike.special === 'rat-matron') && t(' · ignora 1 de Armadura', ' · ignores 1 Armor')}
        {attack.strike.rally && t(' + d4 de Brado', ' + d4 from Rally')}
        {choice || sharedDamage ? '.' : t(' e subtrai a Armadura.', ' and subtracts Armor.')}
        {firebolt && ' ' + t('Na falha, fica Em Chamas (Cd4, ou Cd6 com 1 natural).', 'On a failure, take Burning (Cd4, or Cd6 on a natural 1).')}
        {fortitude && ' ' + t('Na falha, também fica Enjoado e Paralisado (Cd8).', 'On a failure, also become Sickened and Paralyzed (Cd8).')}
        {attack.strike.special === 'bone-gnasher' && ' ' + t('Falhar por 5 ou mais causa +1 de dano e Sangramento.',
          'Failing by 5 or more adds 1 damage and inflicts Bleeding.')}
        {attack.strike.special === 'frost-hound' && ' ' + t('Falhar por 4 ou mais causa Sangramento.', 'Failing by 4 or more inflicts Bleeding.')}
        {attack.strike.special === 'ulrok-momentum' && ' ' + t('Falhar por 5 ou mais deixa o alvo Caído.',
          'Failing by 5 or more leaves the target Prone.')}
        {attack.strike.special === 'frost-hound-leader' && ' ' + t('Falhar por 5 ou mais permite a mordida de um cão adjacente.',
          'Failing by 5 or more allows a bite from an adjacent hound.')}
        </>}
        {takeHighest && ' ' + t('Use o maior dos dois d20.', 'Use the higher of the two d20s.')}</p>
      {autoFail && !attack.automaticBite && <p>{t('Seu estado causa falha automática em Reflexo.', 'Your condition causes an automatic Reflex failure.')}</p>}
      {!autoFail && <div className="solo-defense-options">
        {availableLuck > 0 && <label><input type="checkbox" checked={useLuck} onChange={event => setUseLuck(event.currentTarget.checked)} />
          <span>{t('Gastar 1 Sorte para obter Vantagem', 'Spend 1 Luck for Favor')} · {availableLuck} {t('disponível', 'available')}</span></label>}
        <details className="solo-guide-details">
          <summary>{t('Outras condições ou habilidades', 'Other circumstances or perks')}</summary>
          <label className="field">{t('Condição adicional da Resistência', 'Additional circumstance for the save')}
            <select value={modifier} onChange={event => setModifier(event.currentTarget.value as typeof modifier)}>
              <option value="normal">{t('Nenhuma', 'None')}</option>
              <option value="favor">{t('Vantagem', 'Favor')}</option>
              <option value="hinder">{t('Desvantagem', 'Hinder')}</option>
            </select>
          </label>
          <button type="button" className="text-button" onClick={inspect}>{t('Consultar ficha e habilidades', 'Check sheet and perks')}</button>
        </details>
      </div>}
      <button type="button" className="button solo-primary" disabled={saving || !autoFail && difficulty == null}
        onClick={() => void roll(mode, useLuck, choice)}><Dices size={16} aria-hidden="true" />
        {attack.automaticBite ? t('Rolar dano da mordida', 'Roll bite damage') : autoFail ? t('Resolver falha automática', 'Resolve automatic failure')
          : (choice ? t('Rolar Defesa', 'Roll Defense') : fortitude ? t('Rolar Fortitude', 'Roll Endure') : t('Rolar Reflexo', 'Roll Reflex')) + ' · ' + dice}</button>
    </> : result && <>
      <p ref={output} tabIndex={-1} className="solo-defense-result">
        {attack.roll.autoFail ? <strong>{attack.automaticBite ? t('Mordida automática', 'Automatic bite') : t('Falha automática em Reflexo', 'Automatic Reflex failure')}</strong> : <>
          <strong>{attack.roll.d20.join(' / ')}{attack.roll.bonus ? ' + ' + attack.roll.bonus : attack.roll.penalty ? ' − ' + attack.roll.penalty : ''} → {result.total}</strong>
          {' · '}{result.critical ? t('Crítico', 'Critical') : !result.passed ? t('Fracasso', 'Failure') : t('Êxito', 'Success')}
        </>}
        {emergence && !result.passed && ' · ' + t('Caído', 'Prone')}
        {result.bleeding && ' · ' + t('Sangramento', 'Bleeding')}
        {result.attackerCritical && !result.passed && ' · ' + t('Crítico do atacante', 'Attacker critical')}
        {attack.heroPlan && attack.roll.harm.length > 0 && (' · ' + attack.roll.harm.join(' + ') + ' → ' + result.damage + t(' de dano', ' damage'))}
        {!attack.heroPlan && attack.roll.harm.length > 0 && (' · ' + [...attack.roll.harm, ...[attack.roll.rally, damageDefense?.weak].flatMap(die => die ? [die] : [])].join(' + ')
          + (adjustment > 0 ? ' + ' + adjustment : adjustment < 0 ? ' − ' + Math.abs(adjustment) : '')
          + (sharedDamage && result.passed ? t(' pela metade', ' halved') : '')
          + (damageDefense?.weak ? t(' · Fraqueza', ' · Weak') : ' − ' + attack.roll.armor)
          + (result.reduction ? ' − ' + result.reduction : '')
          + (attack.roll.fireResistant ? t(' · metade pela resistência a fogo', ' · halved by fire resistance') : '')
          + (result.ward ? ' − ' + result.ward + t(' do Escudo Arcano', ' from Ward') : '')
          + ' → ' + result.damage + t(' de dano', ' damage'))}
      </p>
      {damageDefense?.immune && <p>{t('Imunidade da forma de fera', 'Beast form immunity')}</p>}
      {result.tempest > 0 && <p>{t('Tempestade interior', 'Tempest Within')} · −{result.tempest} {t('de dano', 'damage')}</p>}
      {result.frostPoison && !!attack.roll.hp && <p>{t('Mordida venenosa · Enjoado (Cd6)', 'Poisonous bite · Sickened (Cd6)')}</p>}
      {result.corruptedSlam && <p>{t('Golpe corrompido · +1 de dano · Enjoado (Cd6)', 'Blighted Slam · +1 damage · Sickened (Cd6)')}</p>}
      {result.ulrokMomentum && <p>{t('Ímpeto selvagem · Caído', 'Savage Momentum · Prone')}</p>}
      {result.wardenBlow && <p>{t('Golpe do guardião · Caído', 'Warden’s Blow · Prone')}</p>}
      {result.freezingBite && <p>{t('Mordida gélida acrescentou 1 de dano.', 'Frozen bite added 1 damage.')}</p>}
      {!!guard?.reductions.length && <p>{t('Dados de Defesa', 'Defense dice')} · {guard.reductions.map(entry =>
        entry.name[languageIndex] + ' ' + entry.dice.join('+')).join(' / ')} · {t('Maior resultado', 'Highest roll')} {result.reduction}</p>}
      {result.bullyDamage > 0 && guard?.bully && <p>{validBullyGrip(board, attack.hero, guard.bully, movement)?.name}
        {' · '}{result.bullyDamage} {t('de dano pela Defesa', 'damage from Defense')}</p>}
      {result.droppedFocus && <p>{t('Falha por 5 ou mais com dano. A Concentração termina.', 'Failed by 5 or more and took damage. Focus ends.')}</p>}
      {attack.roll.usedLuck && <p>{t('Ao registrar a defesa, 1 Sorte será debitada.', 'Recording the defense spends 1 Luck.')}</p>}
      {attack.ward ? <WardReactionResult reaction={attack.ward} caster={wardCaster} />
        : wardOptions.length > 0 && <WardReactionControls options={wardOptions} saving={saving} send={requestWard} />}
      {!parry && !!parryTargets.length && <label className="field">{t('Aparar feitiço', 'Spell Parry')}
        <select value={selected?.token ?? 0} onChange={event => setRedirect(Number(event.currentTarget.value))} disabled={saving}>
          <option value={0}>{t('Escolher destino', 'Choose a destination')}</option>
          {parryTargets.map(target => <option key={target.token} value={target.token}>{target.name}</option>)}
        </select>
      </label>}
      {parry ? <>
        <p className="solo-defense-result" role="status"><strong>{t('Aparar feitiço', 'Spell Parry')}</strong>
          {' · '}{parryTargets.find(target => target.token === parry.target)?.name}
          {' · '}{[...parry.roll.dice, ...(parry.roll.weak === undefined ? [] : [parry.roll.weak])].join(' + ')}</p>
        <button type="button" className="button solo-primary" disabled={saving} onClick={() => void resolve(parry.choice)}>
          {t('Confirmar redirecionamento', 'Confirm redirection')}
        </button>
      </> : guardedCritical ? <div className="solo-actions">
        <button type="button" className="button solo-primary" disabled={saving} onClick={() => void resolve('guard')}>
          {t('Somar atributo à redução', 'Add stat to reduction')} · {guardedCritical.damage} {t('de dano', 'damage')}</button>
        <button type="button" className="button" disabled={saving} onClick={() => void resolve('luck')}>
          {t('Ganhar 1 Sorte', 'Gain 1 Luck')} · {result.damage} {t('de dano', 'damage')}</button>
        {guardedCritical.damage >= attack.roll.hp && availableLuck > 1 && <button type="button" className="button" disabled={saving}
          onClick={() => void resolve('guard-survive')}>{t('Somar atributo e usar Armadura de Enredo', 'Add stat and use Plot Armor')}</button>}
        {lethal && availableLuck > 0 && <button type="button" className="button" disabled={saving}
          onClick={() => void resolve('luck-survive')}>{t('Ganhar Sorte e usar Armadura de Enredo', 'Gain Luck and use Plot Armor')}</button>}
      </div> : result.critical ? <div className="solo-actions">
        <button type="button" className="button solo-primary" disabled={saving} onClick={() => void submit('action')}>
          {selected ? t('Redirecionar e fazer uma ação', 'Redirect and take an action') : t('Registrar crítico e fazer uma ação', 'Record critical and take an action')}</button>
        <button type="button" className="button" disabled={saving} onClick={() => void submit('luck')}>
          {selected ? t('Redirecionar e ganhar 1 Sorte', 'Redirect and gain 1 Luck') : t('Registrar crítico e ganhar 1 Sorte', 'Record critical and gain 1 Luck')}</button>
      </div> : <>
        {lethal && <p>{t('O dano reduziria os PV a zero e causaria morte. Em Solo, a variante Armadura de Enredo permite gastar 1 Sorte para recuperar PV iguais à Sorte restante.',
          'This damage would reduce HP to zero, causing death. In Solo, the Plot Armor variant lets you spend 1 Luck to regain HP equal to your remaining Luck.')}</p>}
        <div className="solo-actions">
          {lethal && availableLuck > 1 && <button type="button" className="button solo-primary" disabled={saving}
            onClick={() => void resolve('survive')}>{t('Gastar 1 Sorte e sobreviver com ', 'Spend 1 Luck and survive with ')}
            {Math.min(availableLuck - 1, attack.roll.maxHp ?? hero.maxHp ?? availableLuck - 1)} {t('PV', 'HP')}</button>}
          <button type="button" className={lethal && availableLuck > 1 ? 'button' : 'button solo-primary'} disabled={saving}
            onClick={() => void submit('normal')}>{selected ? t('Rolar dano redirecionado', 'Roll redirected damage') : lethal ? t('Aplicar dano e registrar morte', 'Apply damage and record death')
              : result.damage ? t('Aplicar ', 'Apply ') + result.damage + t(' de dano', ' damage') : t('Registrar defesa', 'Record defense')}</button>
        </div>
      </>}
    </>}
  </div>
}
