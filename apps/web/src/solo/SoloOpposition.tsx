import { useEffect, useRef, useState } from 'react'
import { Dices, Flag, MoveRight, Shield, Sparkles, Swords } from 'lucide-react'
import { gmLimits, linkedToken } from '@vagabond/domain/gm-table'
import type { GmEncounter } from '@vagabond/domain/gm-table'
import { useLanguage, useT } from '../sheet/language'
import { attackSkillName } from './hero-attack'
import type { EncounterEnding } from './engine'
import type { CombatMovement } from './combat-movement'
import type { DragonColor } from './dragon-breath'
import type { HeroLink } from './PlayArea'
import { actEnemy, activeEnemy, canFight, defenseMode, defenseResult, effectiveDefenseArmor, finishDefense, guardChoices, initialOpposition, isCombatant, isCommandingEnemy, nextMorale,
  breathDamage, dragonBreathAction, oppositionTargets, planEnemy, rechargeWeb, resolveDragonBreath, resolveMorale, rollDefense, swiftEnemy, swiftTurnDue, webRecharge } from './opposition'
import type { CombatEffect, DefenseChoice, GuardChoice, IncomingAttack, Opposition } from './opposition'

type Props = {
  board: GmEncounter; movement?: CombatMovement; state?: Opposition; heroes: readonly (HeroLink | undefined)[]; saving: boolean; dragonBreath?: DragonColor; enemiesHindered?: boolean
  save: (board: GmEncounter, opposition: Opposition, effect?: CombatEffect) => Promise<boolean>
  record: (ending: EncounterEnding) => void; inspect: (id: string) => void
  reactAttack?: () => void; reactCast?: () => void
}

export function SoloOpposition({ board, movement, state = initialOpposition, heroes, saving, dragonBreath, enemiesHindered, save, record, inspect, reactAttack, reactCast }: Props) {
  const t = useT()
  const turn = state.turn
  const round = board.time.round
  const targets = oppositionTargets(board, heroes, true)
  const group = board.enemies.filter(isCombatant)
  const remaining = group.filter(item => activeEnemy(item) && !board.acted?.enemyIds.includes(item.id))
  const enemy = remaining.filter(item => !turn?.swift || swiftEnemy(item))
    .sort((a, b) => Number(isCommandingEnemy(b) || b.profileId === 'frost-hound-leader')
      - Number(isCommandingEnemy(a) || a.profileId === 'frost-hound-leader') || a.id - b.id)[0]
  const morale = turn && nextMorale(board, state, group, !enemy && !turn.swift)
  const ready = heroes.length > 0 && heroes.every((hero, index) => !canFight(hero) || !!linkedToken(board, { type: 'hero', id: index + 1 }))
  const activeHeroes = targets.filter(target => canFight(target.hero))
  const allActed = activeHeroes.every(target => board.acted?.heroIds.includes(target.id))
  const reaction = turn?.reaction
  const reactingHero = reaction === undefined ? undefined : heroes[reaction - 1]
  const incoming = reaction ? undefined : turn?.incoming
  const target = incoming && heroes[incoming.hero - 1]
  const attacker = incoming && group.find(item => item.id === incoming.enemy)
  const last = state.log.at(-1)
  const title = useRef<HTMLHeadingElement>(null)
  const stage = incoming?.id ?? (reaction ? 'reaction' : turn ? 'opposition' : 'hero')
  const previous = useRef(stage)
  useEffect(() => {
    if (previous.current !== stage) title.current?.focus({ preventScroll: true })
    previous.current = stage
  }, [stage])
  const ending = state.routed || group.every(item => item.hp === 0) ? 'victory' : heroes.length > 0
    && heroes.every(hero => hero?.hp === 0) ? 'defeat' : undefined
  const breath = dragonBreath && turn && !reaction && !morale && !incoming && enemy && dragonBreathAction(board, state, enemy, targets, movement, dragonBreath)
  const web = turn && !reaction && !morale && !incoming && !breath && enemy && webRecharge(board, state, enemy)
  const plan = turn && !reaction && !morale && !incoming && !breath && !web && enemy
    && planEnemy(board, enemy, targets, movement, !!dragonBreath, turn.positioned?.includes(enemy.id), state)
  const startSwift = ready && !!targets.length && swiftTurnDue(board, state)
  const automatic = ending || reaction || incoming ? undefined : startSwift ? 'startSwift' : !turn ? undefined
    : morale ? 'morale' : breath && dragonBreath === 'black' ? 'breath' : web ? 'web' : plan && plan.kind !== 'manual' ? plan.kind : turn.swift && !enemy ? 'finishSwift' : undefined
  const autoStep = automatic && [round, automatic, enemy?.id, state.log.length, state.checked.length].join('/')
  const lastAttempt = useRef<string | undefined>(undefined)
  const [failedStep, setFailedStep] = useState<string>()
  const resolveAutomatic = async () => {
    if (automatic === 'startSwift') return save(board, { ...state, swiftRound: round, turn: { round, damage: 0, swift: true } })
    if (automatic === 'finishSwift') return save(board, { ...state, turn: undefined })
    if (morale) return save(board, resolveMorale(board, state, morale))
    if (enemy && breath && automatic === 'breath') {
      const next = resolveDragonBreath(board, state, enemy, breath, crypto.randomUUID())
      return save(next.board, next.opposition)
    }
    if (enemy && web) return save(board, rechargeWeb(board, state, enemy))
    if (enemy && plan && plan.kind !== 'manual') {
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
  return <section className="solo-opposition" aria-label={t('Turnos e resistências', 'Turns and saves')}>
    <header>
      <span className="solo-opposition-icon">{turn ? <Shield size={20} aria-hidden="true" /> : <Swords size={20} aria-hidden="true" />}</span>
      <div>
        <h4 ref={title} tabIndex={-1}>{turn ? t('Turno dos inimigos', 'Enemy turn') : t('Turno da companhia', 'Company turn')}</h4>
        <p>{t('Vagabond · pp. 8, 12–14 e 22', 'Vagabond · pp. 8, 12–14 and 22')}</p>
      </div>
    </header>
    {ending && !incoming ? <div className="solo-opposition-body">
      <p>{state.routed ? t('Os inimigos estão fugindo. Encerre o encontro se a companhia deixar a patrulha partir.',
        'The enemies are fleeing. End the encounter if the company lets them go.')
        : ending === 'victory' ? t('Todos os inimigos caíram. Registre a vitória.', 'All enemies fell. Record the victory.')
          : t('A companhia ficou sem PV. Registre a derrota.', 'The company ran out of HP. Record the defeat.')}</p>
      <button type="button" className="button solo-primary" disabled={saving} onClick={() => record(ending)}>
        <Flag size={16} aria-hidden="true" />{ending === 'victory' ? t('Registrar vitória', 'Record victory') : t('Registrar derrota', 'Record defeat')}
      </button>
    </div> : incoming && target && attacker ? <Defense key={incoming.id} attack={incoming} enemy={attacker.name}
      hero={target} saving={saving} inspect={() => inspect(target.id)}
      roll={(mode, useLuck, choice) => save(board, { ...state, turn: { ...turn!, incoming: { ...incoming, roll: rollDefense(incoming, target, mode, useLuck, choice) } } })}
      resolve={choice => {
        const next = finishDefense(board, state, target, choice, targets)
        return save(next.board, next.opposition, next.effect)
      }} />
      : incoming ? <p>{t('Vincule novamente a ficha que precisa fazer a resistência.', 'Restore the sheet that needs to make the save.')}</p>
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
            onClick={() => void save(board, { ...state, turn: { ...turn!, reaction: undefined } })}>
            {t('Concluir ação do crítico', 'Finish critical action')}</button>
        </div>
      </div> : startSwift ? <p role="status">{t('Os Cães da Geada agem primeiro.', 'The Frost Hounds act first.')}
        {failedStep === autoStep && <button type="button" className="text-button" disabled={saving} onClick={() => void resolveAutomatic()}>{t('Tentar novamente', 'Retry')}</button>}
      </p> : !turn ? <div className="solo-opposition-body">
        <p>{!ready || !targets.length ? t('Posicione no mapa cada personagem capaz de agir.', 'Place every character who can act on the map.')
          : !activeHeroes.length ? t('A companhia está incapacitada. Continue para o turno dos inimigos ou confira os estados nas fichas.',
            'The company is incapacitated. Continue to the enemy turn or review the conditions on the character sheets.')
          : t('Mova os heróis e resolva suas ações pela ficha. Use Ação realizada para marcar quem já jogou.',
            'Move the heroes and resolve their actions from the sheet. Use Mark acted to track who has played.')}</p>
        {ready && !!targets.length && <button type="button" className="button solo-primary" disabled={saving}
          onClick={() => void save(board, { ...state, turn: { round, damage: 0 } })}>
          <MoveRight size={16} aria-hidden="true" />
          {allActed ? t('Resolver turno dos inimigos', 'Resolve enemy turn') : t('Encerrar turno da companhia', 'End company turn')}
        </button>}
      </div> : autoStep ? <div className="solo-opposition-body" role="status">
        <p>{automatic === 'finishSwift' ? t('Os Cães da Geada terminaram. A companhia joga agora.', 'The Frost Hounds have finished. The company acts now.')
          : automatic === 'morale' ? t('Testando a Moral da oposição.', 'Checking enemy Morale.')
          : automatic === 'breath' && breath ? (enemy?.name ?? '') + ' · ' + (breath.kind === 'prepare'
            ? t('Prepara o sopro ácido', 'Prepares acid breath') : breath.kind === 'release'
              ? t('Exala ácido', 'Breathes acid') : t('Testa a recarga do sopro', 'Checks breath recharge'))
          : automatic === 'web' ? t('A aranha testa a recarga da teia.', 'The spider checks its web recharge.')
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

function Defense({ attack, enemy, hero, saving, inspect, roll, resolve }: {
  attack: IncomingAttack; enemy: string; hero: HeroLink; saving: boolean; inspect: () => void
  roll: (mode: 'normal' | 'favor' | 'hinder', useLuck: boolean, choice?: GuardChoice) => Promise<boolean>
  resolve: (choice: DefenseChoice) => Promise<boolean>
}) {
  const t = useT()
  const languageIndex = useLanguage() === 'en' ? 1 : 0
  const web = attack.strike.special === 'web'
  const fortitude = attack.strike.special === 'venom'
  const autoFail = !fortitude && !canFight(hero)
  const emergence = attack.strike.special === 'maw-emergence'
  const sharedDamage = breathDamage(attack)
  const options = sharedDamage || web || fortitude || emergence ? [] : guardChoices(hero)
  const [guardIndex, setGuard] = useState(-1)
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
  const mode = defenseMode(attack.circumstances, modifier, useLuck, !fortitude && !choice && ['halfling', 'goblin'].includes(hero.ancestry ?? ''))
  const result = attack.roll && defenseResult(attack)
  const difficulty = attack.roll?.difficulty ?? choice?.skill.difficulty ?? hero.saves?.[fortitude ? 'fortitude' : 'reflex']
  const takeHighest = !autoFail && !fortitude && !choice && hero.heroClass === 'dancer'
  const dice = (takeHighest ? '2d20' : 'd20') + (mode === 'favor' ? ' + d6' : mode === 'hinder' ? ' − d6' : '')
  const availableLuck = (attack.roll?.luck ?? hero.luck ?? 0) - Number(!!attack.roll?.usedLuck)
  const lethal = !!(attack.roll && result && result.damage >= attack.roll.hp)
  const guardedCritical = result?.critical && guard && defenseResult(attack, true)
  const skillName = guard ? guard.skill[languageIndex] : choice ? attackSkillName(choice.skill.id)[languageIndex] : fortitude ? t('Fortitude', 'Endure') : t('Reflexos', 'Reflex')
  const baseDamage = attack.strike.sides === 1 ? String(attack.strike.count + (attack.strike.fixedBonus ?? 0))
    : (attack.strike.count > 1 ? attack.strike.count : '') + 'd' + attack.strike.sides
      + (attack.strike.fixedBonus ? (attack.strike.fixedBonus > 0 ? ' + ' : ' − ') + Math.abs(attack.strike.fixedBonus) : '')
  const adjustment = attack.strike.adjustment + (attack.strike.fixedBonus ?? 0) + Number(!!(result?.freezingBite || result?.frenziedBite))
  return <div className="solo-opposition-body solo-defense">
    <p><strong>{enemy} → {hero.name}</strong> · {t(...attack.strike.action)}</p>
    <p>{skillName} {difficulty ?? '—'}{!emergence && ' · ' + t('Armadura', 'Armor') + ' ' + (attack.roll?.armor ?? effectiveDefenseArmor(attack, hero))}
      {!attack.roll && attack.circumstances < 0 && ' · ' + t('O ataque impõe Desvantagem', 'The attack imposes Hinder')}
      {!attack.roll && attack.circumstances > 0 && ' · ' + t('A situação dá Vantagem', 'The situation grants Favor')}</p>
    {!attack.roll ? <>
      {!!options.length && <label className="field">{t('Como se defender?', 'How will you defend?')}
        <select value={guardIndex} onChange={event => setGuard(Number(event.currentTarget.value))}>
          <option value={-1}>{t('Reflexos', 'Reflex')}</option>
          {options.map(({ weapon, skill }, index) => <option key={weapon.id + '-' + skill.id} value={index}>
            {t('Defesa', 'Defense')} · {weapon.name[languageIndex]} · {attackSkillName(skill.id)[languageIndex]} {skill.difficulty}
          </option>)}
        </select>
      </label>}
      <p>{emergence ? t('Na falha, você fica Caído.', 'On a failure, you fall Prone.') : web ? t('Em êxito, você escapa da teia. Na falha, fica Contido pela teia (4 PV, Armadura 1).',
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
        {fortitude && ' ' + t('Na falha, também fica Enjoado e Paralisado (Cd8).', 'On a failure, also become Sickened and Paralyzed (Cd8).')}
        {attack.strike.special === 'bone-gnasher' && ' ' + t('Falhar por 5 ou mais causa +1 de dano e Sangramento.',
          'Failing by 5 or more adds 1 damage and inflicts Bleeding.')}
        {attack.strike.special === 'frost-hound' && ' ' + t('Falhar por 4 ou mais causa Sangramento.', 'Failing by 4 or more inflicts Bleeding.')}
        {attack.strike.special === 'frost-hound-leader' && ' ' + t('Falhar por 5 ou mais permite a mordida de um cão adjacente.',
          'Failing by 5 or more allows a bite from an adjacent hound.')}
        </>}
        {takeHighest && ' ' + t('Use o maior dos dois d20.', 'Use the higher of the two d20s.')}</p>
      {autoFail && <p>{t('Seu estado causa falha automática em Reflexos.', 'Your condition causes an automatic Reflex failure.')}</p>}
      {!autoFail && <div className="solo-defense-options">
        {availableLuck > 0 && <label><input type="checkbox" checked={useLuck} onChange={event => setUseLuck(event.currentTarget.checked)} />
          <span>{t('Gastar 1 Sorte para obter Vantagem', 'Spend 1 Luck for Favor')} · {availableLuck} {t('disponível', 'available')}</span></label>}
        <details className="solo-guide-details">
          <summary>{t('Outras condições ou habilidades', 'Other circumstances or perks')}</summary>
          <label className="field">{t('Condição adicional da resistência', 'Additional circumstance for the save')}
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
        {autoFail ? t('Resolver falha automática', 'Resolve automatic failure')
          : (choice ? t('Rolar Defesa', 'Roll Defense') : fortitude ? t('Rolar Fortitude', 'Roll Endure') : t('Rolar Reflexos', 'Roll Reflex')) + ' · ' + dice}</button>
    </> : result && <>
      <p ref={output} tabIndex={-1} className="solo-defense-result">
        {attack.roll.autoFail ? <strong>{t('Falha automática em Reflexos', 'Automatic Reflex failure')}</strong> : <>
          <strong>{attack.roll.d20.join(' / ')}{attack.roll.bonus ? ' + ' + attack.roll.bonus : attack.roll.penalty ? ' − ' + attack.roll.penalty : ''} → {result.total}</strong>
          {' · '}{result.critical ? t('Crítico', 'Critical') : !result.passed ? t('Fracasso', 'Failure') : t('Êxito', 'Success')}
        </>}
        {emergence && !result.passed && ' · ' + t('Caído', 'Prone')}
        {result.bleeding && ' · ' + t('Sangramento', 'Bleeding')}
        {attack.roll.harm.length > 0 && (' · ' + [...attack.roll.harm, ...(attack.roll.rally ? [attack.roll.rally] : [])].join(' + ')
          + (adjustment > 0 ? ' + ' + adjustment : adjustment < 0 ? ' − ' + Math.abs(adjustment) : '')
          + (sharedDamage && result.passed ? t(' pela metade', ' halved') : '')
          + ' − ' + attack.roll.armor + (result.reduction ? ' − ' + result.reduction : '') + ' → ' + result.damage + t(' de dano', ' damage'))}
      </p>
      {result.frostPoison && !!attack.roll.hp && <p>{t('Mordida venenosa · Enjoado (Cd6)', 'Poisonous bite · Sickened (Cd6)')}</p>}
      {result.freezingBite && <p>{t('Mordida gélida acrescentou 1 de dano.', 'Frozen bite added 1 damage.')}</p>}
      {!!guard?.reductions.length && <p>{t('Dados de Defesa', 'Defense dice')} · {guard.reductions.map(entry =>
        entry.name[languageIndex] + ' ' + entry.dice.join('+')).join(' / ')} · {t('Maior resultado', 'Highest roll')} {result.reduction}</p>}
      {result.droppedFocus && <p>{t('Falha por 5 ou mais com dano. A Concentração termina.', 'Failed by 5 or more and took damage. Focus ends.')}</p>}
      {attack.roll.usedLuck && <p>{t('Ao registrar a defesa, 1 Sorte será debitada.', 'Recording the defense spends 1 Luck.')}</p>}
      {guardedCritical ? <div className="solo-actions">
        <button type="button" className="button solo-primary" disabled={saving} onClick={() => void resolve('guard')}>
          {t('Somar atributo à redução', 'Add stat to reduction')} · {guardedCritical.damage} {t('de dano', 'damage')}</button>
        <button type="button" className="button" disabled={saving} onClick={() => void resolve('luck')}>
          {t('Ganhar 1 Sorte', 'Gain 1 Luck')} · {result.damage} {t('de dano', 'damage')}</button>
        {guardedCritical.damage >= attack.roll.hp && availableLuck > 1 && <button type="button" className="button" disabled={saving}
          onClick={() => void resolve('guard-survive')}>{t('Somar atributo e usar Armadura de Enredo', 'Add stat and use Plot Armor')}</button>}
        {lethal && availableLuck > 0 && <button type="button" className="button" disabled={saving}
          onClick={() => void resolve('luck-survive')}>{t('Ganhar Sorte e usar Armadura de Enredo', 'Gain Luck and use Plot Armor')}</button>}
      </div> : result.critical ? <div className="solo-actions">
        <button type="button" className="button solo-primary" disabled={saving} onClick={() => void resolve('action')}>
          {t('Registrar crítico e fazer uma ação', 'Record critical and take an action')}</button>
        <button type="button" className="button" disabled={saving} onClick={() => void resolve('luck')}>
          {t('Registrar crítico e ganhar 1 Sorte', 'Record critical and gain 1 Luck')}</button>
      </div> : <>
        {lethal && <p>{t('O dano reduziria os PV a zero e causaria morte. Em Solo, a variante Armadura de Enredo permite gastar 1 Sorte para recuperar PV iguais à Sorte restante.',
          'This damage would reduce HP to zero, causing death. In Solo, the Plot Armor variant lets you spend 1 Luck to regain HP equal to your remaining Luck.')}</p>}
        <div className="solo-actions">
          {lethal && availableLuck > 1 && <button type="button" className="button solo-primary" disabled={saving}
            onClick={() => void resolve('survive')}>{t('Gastar 1 Sorte e sobreviver com ', 'Spend 1 Luck and survive with ')}
            {Math.min(availableLuck - 1, attack.roll.maxHp ?? hero.maxHp ?? availableLuck - 1)} {t('PV', 'HP')}</button>}
          <button type="button" className={lethal && availableLuck > 1 ? 'button' : 'button solo-primary'} disabled={saving}
            onClick={() => void resolve('normal')}>{lethal ? t('Aplicar dano e registrar morte', 'Apply damage and record death')
              : result.damage ? t('Aplicar ', 'Apply ') + result.damage + t(' de dano', ' damage') : t('Registrar defesa', 'Record defense')}</button>
        </div>
      </>}
    </>}
  </div>
}
