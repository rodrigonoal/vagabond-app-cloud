import { useContext, useEffect, useRef, useState } from 'react'
import { WardReactionControls, WardReactionResult } from './WardReactionControls'
import type { WardHit } from './ward-reaction'
import type { WardOptionsForHit } from './ward-hit'
import { MistCheckContext, VapourCheckContext } from './CheckDice'
import { Dices } from 'lucide-react'
import { feetPerSquare, formatDistance } from '@vagabond/domain/distance'
import { rangeLimits } from '@vagabond/domain/gear'
import type { GmEncounter } from '@vagabond/domain/gm-table'
import { validBullyGrip } from './bully'
import { gmReferenceProfileById } from '@vagabond/rulebook/gm-reference-profiles'
import { englishSpells } from '@vagabond/rulebook/magic-en'
import { beastStatText } from '../sheet/BeastReference'
import { displayName, useLanguage, useT } from '../sheet/language'
import { attackConditionPenalties, attackCritical, attackDamage, attackDistance, attackEarnsStudy, attackFooting, attackHits, attackModifier, attackNextLuck, attackSkillName, attackTargetVisible, bullyAttackOnCaptive, bullyDamageRelation, combatWeaponOptions, damageCount, naturalDefense, naturalTactics,
  attackTotal, heroGrappleOption, vulnerableTarget, isAttackRelation, isCircumstance, isSkill, isTrollTarget, luckSpent, rollAttackAgain, rollAttackDamage, rollDamageDice, usesFisticuffs,
  canUseImbueCritical, fortifiedBlocks, trollSurvives, withoutTrollArmor, zombieSurvives } from './hero-attack'
import type { AttackCheck, AttackCircumstance, AttackRelation, AttackSelection, CriticalBenefit } from './hero-attack'
import type { CombatMovement } from './combat-movement'
import { fisticuffsChoices, fisticuffsDie } from './fisticuffs'
import type { FisticuffsChoice } from './fisticuffs'
import { heroShove } from './combat-shove'
import type { ShoveChoice } from './combat-shove'
import { enemyImmuneToCondition, forbidsOtherActions } from './spell-effects'
import type { Command } from './engine'
import type { HeroAttackActions, HeroLink } from './PlayArea'
import { beastRecharge } from './beast-actions'
import { AttackImbueControls } from './SoloImbue'
import type { ImbuedAttack } from './SoloImbue'
import { imbueSpell, magicDamageRelation, planImbue } from './weapon-imbue'
import type { ImbueSelection } from './weapon-imbue'
import { alchemicalThrow } from './combat-alchemy'

const diceExpression = (modifier: number) => modifier === 0 ? 'd20' : modifier > 0 ? 'd20 + d6' : 'd20 − d6'

export function AttackSetup({ board, movement, actor, hero, targetId, selectTarget, markedTarget, imbues, submit, close, livingHeroes, ownTurn }: {
  board: GmEncounter; movement?: CombatMovement; actor: number; hero: HeroLink; targetId?: number; selectTarget: (id: number) => void; markedTarget?: number; submit: HeroAttackActions['startAttack']; close: () => void
  imbues: ImbuedAttack[]
  livingHeroes: ReadonlySet<number>; ownTurn: boolean
}) {
  const t = useT()
  const english = useLanguage() === 'en'
  const weapons = combatWeaponOptions(board, actor, hero, movement)
  const targets = board.enemies.filter(enemy => enemy.hp > 0 && enemy.armor !== null)
  const heading = useRef<HTMLHeadingElement>(null)
  useEffect(() => heading.current?.focus(), [])
  const [pickedWeapon, setWeapon] = useState<number>()
  const target = targets.find(enemy => enemy.id === targetId)?.id ?? targets[0]?.id ?? 0
  const [skill, setSkill] = useState('')
  const [ammo, setAmmo] = useState('')
  const [circumstance, setCircumstance] = useState<AttackCircumstance>('normal')
  const [spendLuck, setSpendLuck] = useState(false)
  const [declaredClose, setClose] = useState(false)
  const [relation, setRelation] = useState<AttackRelation>('ordinary')
  const [flanked, setFlanked] = useState(false)
  const [steadyAim, setSteadyAim] = useState(false)
  const [mark, setMark] = useState(false)
  const [pickedImbue, setImbue] = useState<ImbueSelection>()
  const [saving, setSaving] = useState(false)
  const busy = useRef(false)
  const rechargeFor = (id: string) => beastRecharge(hero.beastRecharges, hero.form, id)
  const weaponIndex = pickedWeapon ?? weapons.findIndex(option => !rechargeFor(option.id))
  const weapon = weapons[weaponIndex]
  const recharging = weapon && rechargeFor(weapon.id)
  const imbue = imbues.find(entry => entry.prepared.weapon === weapon?.id)
  const imbueChoice = pickedImbue?.source === imbue?.prepared.key ? pickedImbue : undefined
  const selectedSkill = weapon?.skills.find(option => option.id === skill) ?? weapon?.skills.reduce((best, option) =>
    option.difficulty < best.difficulty ? option : best)
  const selectedAmmo = weapon?.ammo?.find(entry => entry.id === ammo) ?? weapon?.ammo?.find(entry => entry.container) ?? weapon?.ammo?.[0]
  const distance = attackDistance(board, actor, target)
  const flask = weapon && alchemicalThrow(weapon.id)
  const defender = targets.find(enemy => enemy.id === target)
  const held = weapon?.bully === undefined ? undefined : validBullyGrip(board, actor, weapon.bully, movement)
  const sameTarget = held?.id === target
  const blocked = (distance !== undefined || !!flask || !!imbueChoice) && !attackTargetVisible(board, actor, target, movement)
  const defense = weapon && defender && (held ? bullyDamageRelation(defender) : flask ? magicDamageRelation(defender, flask.element)
    : naturalDefense(weapon, defender, hero.heroClass === 'druid' && hero.level >= 6))
  const targetRelation = defense && defense !== 'guided' ? defense : relation
  const closeRange = distance !== undefined ? distance <= feetPerSquare : declaredClose
  const outOfRange = distance !== undefined && selectedSkill?.range != null && distance > selectedSkill.range
  const selection: AttackSelection | undefined = weapon && selectedSkill && target ? {
    actor, target, weapon: weapon.id, alternate: weapon.alternate, thrown: weapon.thrown, skill: selectedSkill.id, ammo: selectedAmmo?.id,
    circumstance, spendLuck, close: closeRange, relation: targetRelation, flanked, steadyAim: !!hero.steadyAim && weapon.rangedWeapon && steadyAim,
    mark: hero.heroClass === 'hunter' && mark && target !== markedTarget ? true : undefined,
    imbue: imbueChoice,
  } : undefined
  const invalidImbue = !!(imbueChoice && imbue && defender
    && (!planImbue(imbue.prepared, imbueChoice, imbue.caster.sheet, imbue.caster.resources, defender, imbue.surgeUsed)
      || imbue.prepared.spell === 'fear' && !!imbueChoice.release && !imbue.fearSources?.some(source =>
        source.id === imbueChoice.release?.fearSource && source.enemyId !== defender.id)))
  const defenseStats = gmReferenceProfileById.get(defender?.profileId ?? '')?.stats
  const terrain = attackFooting(board, { actor, target }, movement)
  const mist = useContext(MistCheckContext)(hero.id)
  const vapours = useContext(VapourCheckContext)(hero.id)
  const penalties = attackConditionPenalties(hero.conditionIds, (!hero.form || !!hero.form.ownActions) && !!hero.restrained, defender?.conditions.includes('invisible'))
  const tactics = weapon?.natural ? naturalTactics(board, { actor, target }, movement, livingHeroes, ownTurn) : undefined
  const pack = !!tactics?.packAllies.length
  const modifier = selection && weapon && defender ? attackModifier(selection, weapon, penalties.vulnerable, defender, flanked || pack, terrain,
    distance, Number(mist) + Number(vapours) + penalties.hinder) : 0
  const expression = diceExpression(modifier)
  const grapple = weapon && selectedSkill && target ? heroGrappleOption(board, actor, target, weapon, selectedSkill,
    !!hero.small, hero.ancestry === 'orc', movement) : undefined
  const gripModifier = selection && grapple && weapon && defender ? attackModifier(selection, weapon, penalties.vulnerable, defender, flanked, terrain,
    distance, Number(mist) + Number(vapours) + penalties.hinder - Number(grapple.smaller && !!hero.grappleFavor)) : 0
  const shove = (!hero.form || !!hero.form.ownActions) && !forbidsOtherActions(hero.conditionIds ?? []) && hero.skills?.some(skill => skill.id === 'brawl' && skill.difficulty != null)
    ? heroShove(board, actor, target, hero, movement) : undefined
  const shoveSelection: AttackSelection = { actor, target, weapon: 'shove', skill: 'brawl', shove: true, alternate: false,
    circumstance, spendLuck, close: true, relation: 'ordinary', flanked, steadyAim: false }
  const shoveModifier = shove && defender ? attackModifier(shoveSelection, { rangedWeapon: false, rangedHinder: false }, penalties.vulnerable,
    defender, flanked, terrain, undefined, Number(mist) + Number(vapours) + penalties.hinder - Number(shove.smaller && !!hero.grappleFavor)) : 0
  const roll = async (choice: AttackSelection) => {
    if (busy.current) return
    busy.current = true
    setSaving(true)
    try { await submit(choice) }
    finally { busy.current = false; setSaving(false) }
  }
  const nameIndex = english ? 1 : 0
  return <section className="solo-card solo-hero-attack" aria-label={t('Preparar ataque', 'Prepare attack')}>
    <h3 ref={heading} tabIndex={-1}>{t('Ataque de ', 'Attack by ') + hero.name}</h3>
    {pack && <p className="quiet">{t('Caça em grupo · Alvo Vulnerável a este ataque', 'Pack Hunter · Target Vulnerable to this attack')}</p>}
    {tactics?.naturalPounce && defender && !enemyImmuneToCondition(defender, 'prone') && <p className="quiet">
      {t('Bote · O acerto derruba o alvo', 'Pounce · A hit knocks the target Prone')}</p>}
    {weapon?.natural?.acidBurn && targetRelation !== 'immune' && <p className="quiet">
      {t('O acerto aplica Em Chamas por Ácido (Cd6).', 'A hit applies Acid Burning (Cd6).')}</p>}
    <form onSubmit={event => {
      event.preventDefault()
      if (selection && !sameTarget && !invalidImbue && !blocked && !outOfRange && !recharging) void roll(selection)
    }}>
      <div className="solo-attack-fields">
        <label className="field">{t('Arma ou arremesso', 'Weapon or throw')}
          <select value={weaponIndex} onChange={event => {
            setWeapon(Number(event.currentTarget.value))
            setSkill('')
            setAmmo('')
            setImbue(undefined)
          }}>
            {weaponIndex === -1 && <option value={-1} disabled>{t('Nenhum ataque disponível', 'No attack available')}</option>}
            {weapons.map((option, index) => {
              const recharge = rechargeFor(option.id)
              return <option key={index} value={index} disabled={!!recharge}>{option.name[nameIndex]} · {option.damage}
                {option.alternate && t(' · técnica alternativa', ' · alternate technique')}
                {recharge && ` · ${t('Recarga', 'Recharge')} Cd${recharge.die}`}</option>
            })}
          </select>
        </label>
        <label className="field">{t('Alvo', 'Target')}
          <select value={target} onChange={event => selectTarget(Number(event.currentTarget.value))}>
            {targets.map(enemy => <option key={enemy.id} value={enemy.id}>{enemy.name} · {enemy.hp}/{enemy.maxHp} {t('PV', 'HP')}</option>)}
          </select>
        </label>
        <label className="field">{t('Perícia de ataque', 'Attack skill')}
          <select value={selectedSkill?.id ?? ''} onChange={event => isSkill(event.currentTarget.value) && setSkill(event.currentTarget.value)}>
            {weapon?.skills.map(option => <option key={option.id} value={option.id}>{attackSkillName(option.id)[nameIndex]} · {option.difficulty}</option>)}
          </select>
        </label>
        <label className="field">{t('Vantagem ou Desvantagem adicionais', 'Additional Favor or Hinder')}
          <select value={circumstance} onChange={event => isCircumstance(event.currentTarget.value) && setCircumstance(event.currentTarget.value)}>
            <option value="normal">{t('Nenhuma', 'None')}</option>
            <option value="favor">{t('Vantagem', 'Favor')}</option>
            <option value="hinder">{t('Desvantagem', 'Hinder')}</option>
          </select>
        </label>
        {weapon?.ammo && <label className="field">{t('Munição', 'Ammunition')}
          <select value={selectedAmmo?.id ?? ''} onChange={event => setAmmo(event.currentTarget.value)}>
            {!weapon.ammo.length && <option value="">{t('Sem munição na carga', 'No carried ammunition')}</option>}
            {weapon.ammo.map(entry => <option key={entry.id} value={entry.id}>{entry.name[nameIndex]}{!entry.container && ' · ' + entry.quantity}</option>)}
          </select>
        </label>}
      </div>
      {imbue && defender && <AttackImbueControls context={imbue} target={defender} choice={imbueChoice} change={setImbue} />}
      {(hero.luck ?? 0) > 0 && <label className="solo-check-label">
        <input type="checkbox" checked={spendLuck} onChange={event => setSpendLuck(event.currentTarget.checked)} />
        {t('Gastar 1 Sorte para obter Vantagem', 'Spend 1 Luck for Favor')}
      </label>}
      {mist && <p className="quiet">{t('Desvantagem pela Névoa.', 'Hinder from Mist.')}</p>}
      {vapours && <p className="quiet">{t('Desvantagem pelos vapores da mina.', 'Hinder from mine fumes.')}</p>}
      {distance === undefined && (selectedSkill?.id === 'ranged' || targets.some(enemy => enemy.id === target && enemy.conditions.includes('unconscious')))
        && <label className="solo-check-label"><input type="checkbox" checked={declaredClose}
          onChange={event => setClose(event.currentTarget.checked)} />{t('Alvo em alcance Imediato', 'Target is at Close range')}</label>}
      {hero.heroClass === 'hunter' && target === markedTarget && <p className="quiet">{t('Alvo marcado', 'Marked target')}</p>}
      {hero.heroClass === 'hunter' && target !== markedTarget && <label className="solo-check-label"><input type="checkbox" checked={mark}
        onChange={event => setMark(event.currentTarget.checked)} />{t('Marcar o alvo ao atacar', 'Mark the target when attacking')}</label>}
      {hero.steadyAim && weapon?.rangedWeapon && <label className="solo-check-label"><input type="checkbox" checked={steadyAim}
        onChange={event => setSteadyAim(event.currentTarget.checked)} />{t('Mira Firme (+2). O alvo não se moveu desde o último turno.',
          'Steady Aim (+2). The target has not moved since your last turn.')}</label>}
      {(defenseStats?.Immune || defenseStats?.Weak) && <ul className="solo-attack-tags">
        {defenseStats.Immune && <li><strong>{t('Imunidades', 'Immunities')}</strong> · {beastStatText(defenseStats.Immune, english)}</li>}
        {defenseStats.Weak && <li><strong>{t('Fraquezas', 'Weaknesses')}</strong> · {beastStatText(defenseStats.Weak, english)}</li>}
      </ul>}
      <details className="solo-guide-details">
        <summary>{t('Defesas e posição do alvo', 'Target defenses and position')}</summary>
        <label className="field">{t('Efeito do tipo de dano', 'Damage type interaction')}
          <select value={targetRelation} disabled={!!defense && defense !== 'guided'}
            onChange={event => isAttackRelation(event.currentTarget.value) && setRelation(event.currentTarget.value)}>
            <option value="ordinary">{t('Dano normal', 'Ordinary damage')}</option>
            <option value="weak">{t('O alvo tem Fraqueza a este dano', 'Target is Weak to this damage')}</option>
            <option value="immune">{t('O alvo tem Imunidade a este dano', 'Target is Immune to this damage')}</option>
          </select>
        </label>
        <label className="solo-check-label"><input type="checkbox" checked={flanked} onChange={event => setFlanked(event.currentTarget.checked)} />
          {t('O alvo está flanqueado (+2 de dano)', 'Target is flanked (+2 damage)')}</label>
        <p>{t('Inclua o saldo das circunstâncias que dependem da cena, como visibilidade.',
          'Include the net effect of circumstances that depend on the scene, such as visibility.')}</p>
      </details>
      <p className="quiet">
        {distance !== undefined && formatDistance(distance, english) + ' · '}
        {closeRange && selectedSkill?.id === 'ranged' && weapon?.rangedHinder && t('Pontaria em alcance Imediato · ', 'Ranged at Close · ')}
        {weapon?.throwHinder && distance !== undefined && distance > rangeLimits.near && t('Arremesso a alcance Distante · Desvantagem · ', 'Thrown at Far range · Hinder · ')}
        {hero.restrained && t('Contido · ', 'Restrained · ')}
        {terrain.actor && t('Vulnerável no terreno difícil · ', 'Vulnerable in difficult terrain · ')}
        {defender && weapon && vulnerableTarget(defender, weapon, flanked, terrain.target) && t('Alvo Vulnerável · ', 'Vulnerable target · ')}
        {selectedSkill && t('Crítico ', 'Crit ') + (selectedSkill.crit - Number(hero.heroClass === 'hunter' && (mark || target === markedTarget)
          && selectedSkill.vicious && !selectedSkill.keen)) + '+'}
        {outOfRange && ' · ' + t('Alvo fora do alcance da arma', 'Target is beyond weapon range')}
        {sameTarget && ' · ' + t('Escolha outro alvo para golpear.', 'Choose another target to strike.')}
        {blocked && ' · ' + t('É preciso ter uma linha livre até o alvo no mapa.', 'A clear line to the target is required on the map.')}
      </p>
      <div className="solo-actions">
        <button className="button solo-primary" disabled={saving || !selection || sameTarget || outOfRange || blocked || invalidImbue || !!recharging || !!weapon?.ammo && !selectedAmmo}>
          <Dices size={16} aria-hidden="true" />{t('Rolar ataque', 'Roll attack')} · {expression}
        </button>
        {selection && grapple && <button type="button" className="button" disabled={saving} onClick={() => void roll({
          ...selection, grapple: 'grab', imbue: undefined, ammo: undefined, mark: undefined, relation: 'ordinary', steadyAim: false,
        })}><Dices size={16} aria-hidden="true" />{t('Agarrar', 'Grapple')} · {diceExpression(gripModifier)}</button>}
        {shove && <button type="button" className="button" disabled={saving} onClick={() => void roll(shoveSelection)}>
          <Dices size={16} aria-hidden="true" />{t('Empurrar', 'Shove')} · {diceExpression(shoveModifier)}{shove.plan.bonus > 0 && ' + ' + shove.plan.bonus}</button>}
        <button type="button" className="text-button solo-cancel" disabled={saving} onClick={close}>{t('Voltar ao tabuleiro', 'Back to board')}</button>
      </div>
    </form>
  </section>
}

export function AttackResolution({ board, movement, attack, shoveOptions, reservedLuck = 0, criticalAction, nativeTrolls, send, finish, wardOptions, wardCaster }: {
  board: GmEncounter; movement?: CombatMovement; attack: AttackCheck; criticalAction?: boolean; nativeTrolls?: boolean; send: (command: Command) => Promise<boolean>; finish: HeroAttackActions['finishAttack']
  shoveOptions: readonly ShoveChoice[]; reservedLuck?: number; wardOptions: WardOptionsForHit; wardCaster?: string
}) {
  const t = useT()
  const language = useLanguage()
  const english = language === 'en'
  const [saving, setSaving] = useState(false)
  const [acted, setActed] = useState(!attack.plan.dualWield)
  const paired = attack.plan.swordSorcery === 'second'
  const [sunlight, setSunlight] = useState(!!attack.wardSunlight)
  const [shoveIndex, setShoveIndex] = useState('')
  const zombie = zombieSurvives(board, attack)
  const troll = nativeTrolls && isTrollTarget(board, attack)
  const exposedTroll = troll && sunlight
  const busy = useRef(false)
  const run = async (action: () => Promise<boolean>) => {
    if (busy.current) return
    busy.current = true
    setSaving(true)
    try { await action() }
    finally { busy.current = false; setSaving(false) }
  }
  const result = useRef<HTMLOutputElement>(null)
  useEffect(() => result.current?.focus(), [attack.d20.length])
  const { plan, damage } = attack
  const flask = alchemicalThrow(plan.weapon)
  const imbue = plan.imbue?.release
  const spell = plan.imbue && imbueSpell(plan.imbue.spell)
  const hit = attackHits(attack)
  const crit = attackCritical(attack)
  const staged = usesFisticuffs(attack)
  const fists = attack.fists
  const last = fists?.dice.at(-1)
  const canReroll = !damage && !fists && attack.d20.length < 20 && luckSpent(attack) < plan.luck - reservedLuck
  const die = fisticuffsDie(attack)
  const dice = (benefit?: CriticalBenefit) => run(() => staged
    ? send({ type: 'fisticuffsDie', key: attack.key, benefit, faces: rollDamageDice(1, die.sides, die.explosionFrom)[0]! })
    : send({ type: 'attackDamage', key: attack.key, damage: rollAttackDamage(attack, benefit) }))
  const options = last && !last.choice && !damage ? fisticuffsChoices(board, attack, movement) : []
  const choose = (choice: FisticuffsChoice) => {
    if (!fists || !last) return Promise.resolve()
    const next = { ...attack, fists: { ...fists, dice: [...fists.dice.slice(0, -1), { ...last, choice }] } }
    const harm = next.fists.dice.length === damageCount(attack) ? rollAttackDamage(next, fists.benefit) : undefined
    return run(() => send({ type: 'fisticuffsChoice', key: attack.key, choice, damage: harm }))
  }
  const automatic = useRef<number | undefined>(undefined)
  useEffect(() => {
    const index = fists?.dice.length
    if (!index || options.length !== 1 || saving || automatic.current === index) return
    automatic.current = index
    void choose(options[0]!)
  })
  const nextLuck = attackNextLuck(attack)
  const damageDice = damage && [...damage.dice, ...damage.sneak]
  const ready = !!(plan.grapple || plan.shove) || !hit || !!damage
  const forceTarget = plan.shove?.forceUnrelenting && hit && board.enemies.find(enemy => enemy.id === plan.target)
  const shoveChoice = shoveOptions.length === 1 ? shoveOptions[0] : shoveIndex ? shoveOptions[Number(shoveIndex) - 1] : undefined
  const wardHit: WardHit = { type: 'attack', key: attack.key, target: plan.target, ...(sunlight && { sunlight: true as const }) }
  const wards = plan.grapple || plan.shove ? [] : wardOptions(wardHit)
  const captive = bullyAttackOnCaptive(board, attack)
  return <section className="solo-card solo-hero-attack" aria-label={t('Resolver ataque', 'Resolve attack')}>
    <h3>{plan.actorName} → {plan.targetName}</h3>
    <p>{plan.weaponName[english ? 1 : 0]} · {attackSkillName(plan.skill)[english ? 1 : 0]} {plan.difficulty}</p>
    {plan.shove?.crowdControl && <p>{t('Controle de Campo · sem gastar Ação', 'Crowd Control · no Action spent')}</p>}
    {plan.grapple && <p>{plan.grapple.hold ? hit ? t('O inimigo continua Contido.', 'The enemy stays Restrained.')
      : t('O inimigo se solta e recupera metade da Velocidade.', 'The enemy escapes and regains half its Speed.')
      : hit ? t('O alvo fica Contido.', 'The target becomes Restrained.') : t('O agarrão falhou.', 'The grapple failed.')}</p>}
    {plan.towerBlade && <p className="quiet">{t('Lâminas da Fúria · +1 de dano da arma', 'Blades of Fury · +1 weapon damage')}</p>}
    {imbue && spell && <p>{t('Imbuir', 'Imbue')} · {displayName(language, spell)} · {imbue.price} Mana
      {imbue.hpPayment > 0 && ' + ' + imbue.hpPayment + ' ' + t('PV', 'HP')}{imbue.surge && ' · ' + t('Surto arcano', 'Arcane Surge')}</p>}
    {plan.consecrated && <p>{t('Consagração · +1 de dano contra mortos-vivos', 'Consecration · +1 damage against Undead')}</p>}
    <output ref={result} tabIndex={-1} role="status" className="solo-attack-result" aria-label={t('Resultado de ataque', 'Attack result')}>
      d20 {attack.d20.join(' → ')}{attack.bonus && (plan.modifier > 0 ? ' + ' : ' − ') + attack.bonus}
      {plan.shove && plan.shove.bonus > 0 && ' + ' + plan.shove.bonus}
      {' = '}{attackTotal(attack)} · <strong>{crit ? t('Crítico', 'Critical') : hit ? t('Acerto', 'Hit') : t('Erro', 'Miss')}</strong>
    </output>
    {forceTarget && !enemyImmuneToCondition(forceTarget, 'dazed') &&
      <p>{t('Força Implacável · o alvo ficará Atordoado (Cd4).', 'Force Unrelenting · the target will be Dazed (Cd4).')}</p>}
    {plan.shove && hit && <label className="field">{t('Resultado do empurrão', 'Shove outcome')}
      <select value={shoveOptions.length === 1 ? '1' : shoveIndex} onChange={event => setShoveIndex(event.currentTarget.value)}>
        {shoveOptions.length !== 1 && <option value="">{t('Escolha o efeito', 'Choose the effect')}</option>}
        {shoveOptions.map((choice, index) => <option key={index} value={index + 1}>{choice.kind === 'prone' ? t('Derrubar', 'Knock Prone')
          : (choice.launch ? t('Arremessar para', 'Launch to') : t('Empurrar para', 'Shove to')) + ` ${choice.to.x + 1}, ${choice.to.y + 1}`}</option>)}
      </select>
    </label>}
    {attackEarnsStudy(attack) && <p>{t('Eureca · +1 dado de Estudo ao confirmar', 'Eureka · +1 Studied die on confirmation')}</p>}
    {!ready && !fists && crit && <p>{t('Escolha o benefício do crítico para rolar o dano.', 'Choose the critical benefit to roll damage.')}</p>}
    <div className="solo-actions">
      {!ready && !fists && crit && <>
        <button type="button" className="button solo-primary" disabled={saving} onClick={() => void dice('damage')}>
          <Dices size={16} aria-hidden="true" />{t('Somar atributo ao dano', 'Add stat to damage')} (+{plan.attribute})
        </button>
        <button type="button" className="button" disabled={saving} onClick={() => void dice('luck')}>{t('Ganhar 1 Sorte e rolar dano', 'Gain 1 Luck and roll damage')}</button>
        {canUseImbueCritical(plan) && <button type="button" className="button" disabled={saving} onClick={() => void dice('spell')}>
          {t('Usar o crítico do feitiço', 'Use the spell critical')}</button>}
      </>}
      {!ready && !fists && !crit && <button type="button" className="button solo-primary" disabled={saving} onClick={() => void dice()}>
        <Dices size={16} aria-hidden="true" />{t('Rolar dano', 'Roll damage')}{staged && ' · d' + die.sides}
      </button>}
      {fists && !ready && last?.choice && <button type="button" className="button solo-primary" disabled={saving} onClick={() => void dice()}>
        <Dices size={16} aria-hidden="true" />{t('Rolar próximo dado', 'Roll next die')} · d{die.sides}{die.overflow > 0 && ' + ' + die.overflow}
      </button>}
      {canReroll && <button type="button" className="button" disabled={saving}
        onClick={() => void run(() => send({ type: 'attackReroll', key: attack.key, face: rollAttackAgain() }))}>
        {t('Rerrolar d20 · 1 Sorte', 'Reroll d20 · 1 Luck')}</button>}
    </div>
    {fists && <section className="solo-consequence" aria-label={t('Arte dos punhos', 'Fisticuffs')}>
      <strong>{t('Arte dos punhos', 'Fisticuffs')}</strong>
      <p>{fists.dice.map((roll, index) => {
        const { sides, overflow } = fisticuffsDie(attack, index)
        return 'd' + sides + ' → ' + roll.faces.join(' + ') + (overflow ? ' + ' + overflow : '')
      }).join(' / ')}</p>
      {!!options.length && <div className="solo-actions">
        {options.map(choice => <button key={choice.kind === 'push' ? `${choice.kind}-${choice.to.x}-${choice.to.y}` : choice.kind}
          type="button" className="button" disabled={saving} onClick={() => void choose(choice)}>
          {choice.kind === 'grow' ? t('Aumentar os próximos dados', 'Increase the next dice')
            : choice.kind === 'grapple' ? t('Agarrar o alvo', 'Grapple the target')
              : choice.kind === 'prone' ? t('Derrubar o alvo', 'Knock the target Prone')
                : choice.kind === 'push' ? t('Empurrar para', 'Shove to') + ` ${choice.to.x + 1}, ${choice.to.y + 1}` : ''}
        </button>)}
      </div>}
    </section>}
    {damage && <div className="solo-consequence">
      <strong>{fortifiedBlocks(board, attack) ? 0 : attackDamage(exposedTroll ? withoutTrollArmor(attack) : attack)} {t('de dano após defesas', 'damage after defenses')}</strong>
      {fortifiedBlocks(board, attack) && <p>{t('Fortificado bloqueia o dano e perde 1 ponto com o acerto.',
        'Fortified blocks the damage and loses one point from the hit.')}</p>}
      {captive && <p>{captive.plan.targetName} · {attackDamage(captive)} {t('de dano após defesas', 'damage after defenses')}</p>}
      {!!damageDice?.length && <p>{t('Dados', 'Dice')} · {damage.dice.map(chain => chain.join(' + ')).join(' / ')}
        {damage.sneak.length > 0 && ' · ' + t('Ataque Furtivo', 'Sneak Attack') + ' ' + damage.sneak.map(chain => chain.join(' + ')).join(' / ')}</p>}
      {damage.imbue?.dice.length ? <p>{t('Dados do feitiço', 'Spell dice')} · {damage.imbue.dice.map(chain => chain.join(' + ')).join(' / ')}
        {damage.imbue.weak && ' · ' + t('Fraqueza', 'Weakness') + ' ' + damage.imbue.weak.join(' + ')}</p> : null}
      {spell && imbue && imbue.relation !== 'immune' && (imbue.mode !== 'damage' || damage.benefit === 'spell')
        && spell.id !== 'burn' && spell.id !== 'cure' && <p>{damage.benefit === 'spell' && spell.critical
          ? t(spell.critical, englishSpells[spell.id]?.critical ?? spell.critical)
          : t(spell.description, englishSpells[spell.id]?.description ?? spell.description)}</p>}
      {(zombie || troll) && <>
        {troll ? <p>{sunlight ? t('A luz solar suspende a Armadura e a Regeneração do troll.', 'Sunlight suspends the troll’s Armor and Regeneration.')
          : trollSurvives(board, attack) ? t('A Regeneração conserva 1 PV contra este ataque.', 'Regeneration keeps the target at 1 HP against this attack.')
            : t('A Regeneração cede diante de dano de Ácido ou Fogo.', 'Acid or Fire damage bypasses Regeneration.')}</p>
          : <p>{sunlight ? t('A luz solar permite reduzir o alvo a 0 PV.', 'Sunlight lets the attack reduce the target to 0 HP.')
            : t('Zumbi conserva 1 PV com este ataque.', 'Zombie keeps the target at 1 HP against this attack.')}</p>}
        <label className="solo-check-label"><input type="checkbox" checked={sunlight} onChange={event => setSunlight(event.currentTarget.checked)} />
          {t('Alvo sob luz solar', 'Target in sunlight')}</label>
      </>}
      <p>{imbue ? t('A Armadura é aplicada uma vez ao dano combinado.', 'Armor is applied once to the combined damage.')
        : plan.relation === 'ordinary' ? t('Armadura aplicada', 'Armor applied') + ' · ' + (exposedTroll ? 0 : Math.max(0, plan.armor - damage.sneak.length))
        : plan.relation === 'weak' ? t('Fraqueza ignora Armadura e acrescenta um dado.', 'Weakness ignores armor and adds a die.')
          : t('Imunidade anula o dano.', 'Immunity prevents damage.')}</p>
    </div>}
    {attack.ward ? <WardReactionResult reaction={attack.ward} caster={wardCaster} />
      : wards.length > 0 && <WardReactionControls options={wards} hit={wardHit} saving={saving} send={command => run(() => send(command))} />}
    {ready && <>
      {nextLuck !== plan.luck && <p>{t('Sorte', 'Luck')} · {plan.luck} → {nextLuck}</p>}
      {plan.consumesAmmo && <p>{t('Consome 1 unidade de munição.', 'Uses 1 unit of ammunition.')}</p>}
      {flask && <p>{t('Consome 1 frasco. Um acerto pode deixar o alvo Em Chamas (Cd4).', 'Uses one flask. A hit can leave the target Burning (Cd4).')}</p>}
      {paired && <p>{t('Ataque de Espada e feitiçaria', 'Sword & Sorcery Attack')}</p>}
      {!criticalAction && !flask && !paired && !plan.grapple && !plan.shove && !plan.naturalDice && <label className="solo-check-label"><input type="checkbox" checked={acted} onChange={event => setActed(event.currentTarget.checked)} />
        {t('Marcar a ação do herói como concluída', 'Mark the hero’s action as complete')}</label>}
      <button type="button" className="button solo-primary" disabled={saving || !!plan.shove && hit && !shoveChoice}
        onClick={() => void run(() => finish(attack.key, !criticalAction && !plan.grapple?.hold && (acted || !!flask || paired || !!plan.grapple || !!plan.shove),
          !plan.grapple && !plan.shove && Boolean((zombie || troll) && sunlight), shoveChoice))}>
        {plan.shove ? t('Confirmar empurrão', 'Confirm shove') : plan.grapple?.hold ? t('Confirmar resistência ao escape', 'Confirm grapple contest')
          : plan.grapple ? t('Confirmar agarrão', 'Confirm grapple') : t('Confirmar ataque', 'Confirm attack')}</button>
    </>}
  </section>
}
