import { useEffect, useRef, useState } from 'react'
import { Dices } from 'lucide-react'
import { feetPerSquare, formatDistance } from '@vagabond/domain/distance'
import { rangeLimits } from '@vagabond/domain/gear'
import type { GmEncounter } from '@vagabond/domain/gm-table'
import { gmReferenceProfileById } from '@vagabond/rulebook/gm-reference-profiles'
import { beastStatText } from '../sheet/BeastReference'
import { useLanguage, useT } from '../sheet/language'
import { attackCritical, attackDamage, attackDistance, attackFooting, attackHits, attackModifier, attackNextLuck, attackSkillName,
  attackTotal, vulnerableTarget, isAttackRelation, isCircumstance, isSkill, isTrollTarget, luckSpent, rollAttackAgain, rollAttackDamage,
  fortifiedBlocks, trollSurvives, withoutTrollArmor, zombieSurvives } from './hero-attack'
import type { AttackCheck, AttackCircumstance, AttackRelation, AttackSelection, CriticalBenefit } from './hero-attack'
import type { CombatMovement } from './combat-movement'
import type { Command } from './engine'
import type { HeroAttackActions, HeroLink } from './PlayArea'

export function AttackSetup({ board, movement, actor, hero, targetId, selectTarget, markedTarget, submit, close }: {
  board: GmEncounter; movement?: CombatMovement; actor: number; hero: HeroLink; targetId?: number; selectTarget: (id: number) => void; markedTarget?: number; submit: HeroAttackActions['startAttack']; close: () => void
}) {
  const t = useT()
  const english = useLanguage() === 'en'
  const weapons = hero.weapons ?? []
  const targets = board.enemies.filter(enemy => enemy.hp > 0 && enemy.armor !== null)
  const heading = useRef<HTMLHeadingElement>(null)
  useEffect(() => heading.current?.focus(), [])
  const [weaponIndex, setWeapon] = useState(0)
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
  const [saving, setSaving] = useState(false)
  const busy = useRef(false)
  const weapon = weapons[weaponIndex]
  const selectedSkill = weapon?.skills.find(option => option.id === skill) ?? weapon?.skills.reduce((best, option) =>
    option.difficulty < best.difficulty ? option : best)
  const selectedAmmo = weapon?.ammo?.find(entry => entry.id === ammo) ?? weapon?.ammo?.find(entry => entry.container) ?? weapon?.ammo?.[0]
  const distance = attackDistance(board, actor, target)
  const closeRange = distance !== undefined ? distance <= feetPerSquare : declaredClose
  const outOfRange = distance !== undefined && selectedSkill?.range != null && distance > selectedSkill.range
  const selection: AttackSelection | undefined = weapon && selectedSkill && target ? {
    actor, target, weapon: weapon.id, alternate: weapon.alternate, thrown: weapon.thrown, skill: selectedSkill.id, ammo: selectedAmmo?.id,
    circumstance, spendLuck, close: closeRange, relation, flanked, steadyAim: !!hero.steadyAim && weapon.rangedWeapon && steadyAim,
    mark: hero.heroClass === 'hunter' && mark && target !== markedTarget ? true : undefined,
  } : undefined
  const defender = targets.find(enemy => enemy.id === target)
  const defenseStats = gmReferenceProfileById.get(defender?.profileId ?? '')?.stats
  const terrain = attackFooting(board, { actor, target }, movement)
  const modifier = selection && weapon && defender ? attackModifier(selection, weapon, !!hero.restrained, defender, flanked, terrain, distance) : 0
  const expression = modifier === 0 ? 'd20' : modifier > 0 ? 'd20 + d6' : 'd20 − d6'
  const nameIndex = english ? 1 : 0
  return <section className="solo-card solo-hero-attack" aria-label={t('Preparar ataque', 'Prepare attack')}>
    <h3 ref={heading} tabIndex={-1}>{t('Ataque de ', 'Attack by ') + hero.name}</h3>
    <form onSubmit={async event => {
      event.preventDefault()
      if (busy.current || !selection) return
      busy.current = true
      setSaving(true)
      try { await submit(selection) }
      finally { busy.current = false; setSaving(false) }
    }}>
      <div className="solo-attack-fields">
        <label className="field">{t('Arma ou arremesso', 'Weapon or throw')}
          <select value={weaponIndex} onChange={event => {
            setWeapon(Number(event.currentTarget.value))
            setSkill('')
            setAmmo('')
          }}>
            {weapons.map((option, index) => <option key={index} value={index}>{option.name[nameIndex]} · {option.damage}
              {option.alternate && t(' · técnica alternativa', ' · alternate technique')}</option>)}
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
      {(hero.luck ?? 0) > 0 && <label className="solo-check-label">
        <input type="checkbox" checked={spendLuck} onChange={event => setSpendLuck(event.currentTarget.checked)} />
        {t('Gastar 1 Sorte para obter Vantagem', 'Spend 1 Luck for Favor')}
      </label>}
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
          <select value={relation} onChange={event => isAttackRelation(event.currentTarget.value) && setRelation(event.currentTarget.value)}>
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
      </p>
      <div className="solo-actions">
        <button className="button solo-primary" disabled={saving || !selection || outOfRange || !!weapon?.ammo && !selectedAmmo}>
          <Dices size={16} aria-hidden="true" />{t('Rolar ataque', 'Roll attack')} · {expression}
        </button>
        <button type="button" className="text-button solo-cancel" disabled={saving} onClick={close}>{t('Voltar ao tabuleiro', 'Back to board')}</button>
      </div>
    </form>
  </section>
}

export function AttackResolution({ board, attack, criticalAction, nativeTrolls, send, finish }: {
  board: GmEncounter; attack: AttackCheck; criticalAction?: boolean; nativeTrolls?: boolean; send: (command: Command) => Promise<boolean>; finish: HeroAttackActions['finishAttack']
}) {
  const t = useT()
  const english = useLanguage() === 'en'
  const [saving, setSaving] = useState(false)
  const [acted, setActed] = useState(!attack.plan.dualWield)
  const [sunlight, setSunlight] = useState(false)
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
  const hit = attackHits(attack)
  const crit = attackCritical(attack)
  const canReroll = !damage && attack.d20.length < 20 && luckSpent(attack) < plan.luck
  const dice = (benefit?: CriticalBenefit) => run(() => send({ type: 'attackDamage', key: attack.key, damage: rollAttackDamage(attack, benefit) }))
  const nextLuck = attackNextLuck(attack)
  const damageDice = damage && [...damage.dice, ...damage.sneak]
  const ready = !hit || !!damage
  return <section className="solo-card solo-hero-attack" aria-label={t('Resolver ataque', 'Resolve attack')}>
    <h3>{plan.actorName} → {plan.targetName}</h3>
    <p>{plan.weaponName[english ? 1 : 0]} · {attackSkillName(plan.skill)[english ? 1 : 0]} {plan.difficulty}</p>
    {plan.consecrated && <p>{t('Consagração · +1 de dano contra mortos-vivos', 'Consecration · +1 damage against Undead')}</p>}
    <output ref={result} tabIndex={-1} role="status" className="solo-attack-result" aria-label={t('Resultado de ataque', 'Attack result')}>
      d20 {attack.d20.join(' → ')}{attack.bonus && (plan.modifier > 0 ? ' + ' : ' − ') + attack.bonus}
      {' = '}{attackTotal(attack)} · <strong>{crit ? t('Crítico', 'Critical') : hit ? t('Acerto', 'Hit') : t('Erro', 'Miss')}</strong>
    </output>
    {!ready && crit && <p>{t('Escolha o benefício do crítico para rolar o dano.', 'Choose the critical benefit to roll damage.')}</p>}
    <div className="solo-actions">
      {!ready && crit && <>
        <button type="button" className="button solo-primary" disabled={saving} onClick={() => void dice('damage')}>
          <Dices size={16} aria-hidden="true" />{t('Somar atributo ao dano', 'Add stat to damage')} (+{plan.attribute})
        </button>
        <button type="button" className="button" disabled={saving} onClick={() => void dice('luck')}>{t('Ganhar 1 Sorte e rolar dano', 'Gain 1 Luck and roll damage')}</button>
      </>}
      {!ready && !crit && <button type="button" className="button solo-primary" disabled={saving} onClick={() => void dice()}>
        <Dices size={16} aria-hidden="true" />{t('Rolar dano', 'Roll damage')}
      </button>}
      {canReroll && <button type="button" className="button" disabled={saving}
        onClick={() => void run(() => send({ type: 'attackReroll', key: attack.key, face: rollAttackAgain() }))}>
        {t('Rerrolar d20 · 1 Sorte', 'Reroll d20 · 1 Luck')}</button>}
    </div>
    {damage && <div className="solo-consequence">
      <strong>{fortifiedBlocks(board, attack) ? 0 : attackDamage(exposedTroll ? withoutTrollArmor(attack) : attack)} {t('de dano após defesas', 'damage after defenses')}</strong>
      {fortifiedBlocks(board, attack) && <p>{t('Fortificado bloqueia o dano e perde 1 ponto com o acerto.',
        'Fortified blocks the damage and loses one point from the hit.')}</p>}
      {!!damageDice?.length && <p>{t('Dados', 'Dice')} · {damage.dice.map(chain => chain.join(' + ')).join(' / ')}
        {damage.sneak.length > 0 && ' · ' + t('Ataque Furtivo', 'Sneak Attack') + ' ' + damage.sneak.map(chain => chain.join(' + ')).join(' / ')}</p>}
      {(zombie || troll) && <>
        {troll ? <p>{sunlight ? t('A luz solar suspende a Armadura e a Regeneração do troll.', 'Sunlight suspends the troll’s Armor and Regeneration.')
          : trollSurvives(board, attack) ? t('A Regeneração conserva 1 PV contra este ataque.', 'Regeneration keeps the target at 1 HP against this attack.')
            : t('A Regeneração cede diante de dano de Ácido ou Fogo.', 'Acid or Fire damage bypasses Regeneration.')}</p>
          : <p>{sunlight ? t('A luz solar permite reduzir o alvo a 0 PV.', 'Sunlight lets the attack reduce the target to 0 HP.')
            : t('Zumbi conserva 1 PV com este ataque.', 'Zombie keeps the target at 1 HP against this attack.')}</p>}
        <label className="solo-check-label"><input type="checkbox" checked={sunlight} onChange={event => setSunlight(event.currentTarget.checked)} />
          {t('Alvo sob luz solar', 'Target in sunlight')}</label>
      </>}
      <p>{plan.relation === 'ordinary' ? t('Armadura aplicada', 'Armor applied') + ' · ' + (exposedTroll ? 0 : Math.max(0, plan.armor - damage.sneak.length))
        : plan.relation === 'weak' ? t('Fraqueza ignora Armadura e acrescenta um dado.', 'Weakness ignores armor and adds a die.')
          : t('Imunidade anula o dano.', 'Immunity prevents damage.')}</p>
    </div>}
    {ready && <>
      {nextLuck !== plan.luck && <p>{t('Sorte', 'Luck')} · {plan.luck} → {nextLuck}</p>}
      {plan.consumesAmmo && <p>{t('Consome 1 unidade de munição.', 'Uses 1 unit of ammunition.')}</p>}
      {!criticalAction && <label className="solo-check-label"><input type="checkbox" checked={acted} onChange={event => setActed(event.currentTarget.checked)} />
        {t('Marcar a ação do herói como concluída', 'Mark the hero’s action as complete')}</label>}
      <button type="button" className="button solo-primary" disabled={saving} onClick={() => void run(() => finish(attack.key, !criticalAction && acted, Boolean((zombie || troll) && sunlight)))}>
        {t('Confirmar ataque', 'Confirm attack')}</button>
    </>}
  </section>
}
