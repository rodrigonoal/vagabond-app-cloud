import { useState } from 'react'
import { useLanguage, useT } from '../sheet/language'
import { formatDistance } from '@vagabond/domain/distance'
import { itemById, itemKey, metalById } from '@vagabond/domain/gear'
import { gmLimits } from '@vagabond/domain/gm-table'
import type { GmEncounter, GmToken } from '@vagabond/domain/gm-table'
import { combatTravelModes, movementRules, tokenMovementRules } from './combat-movement'
import type { CombatMovement, CombatStep, TravelMode } from './combat-movement'
import { changeMesmerInventory, heroMesmerAttackOptions, mesmerDestinations, mesmerDrops, mesmerPickup } from './mesmer'
import type { ObjectHold } from './spell-effects'
import type { MesmerCommand, MesmerDecision, MesmerOrder } from './mesmer'
import { compelledCreatureAttacks, compelledDragonBreath } from './opposition'
import type { DragonColor } from './dragon-breath'
import type { Opposition } from './opposition'
import { attackSkillName } from './hero-attack'
import type { AttackPlan } from './hero-attack'
import type { HeroLink } from './PlayArea'
import { castTargetName } from './spell-cast'
import { spellSpeed } from './spell-movement'
import type { SpellSpeed } from './spell-movement'

export function MesmerControls({ board, heroes, movement, speeds, order, marker, saving, send, attack, objectHolds, opposition, dragonBreath }: {
  board: GmEncounter; heroes: readonly (HeroLink | undefined)[]; movement?: CombatMovement; speeds?: readonly SpellSpeed[]
  order: MesmerOrder; marker: GmToken; saving: boolean; send: (command: MesmerCommand) => Promise<boolean>; attack?: () => void
  objectHolds?: readonly ObjectHold[]; opposition?: Opposition; dragonBreath?: DragonColor
}) {
  const t = useT()
  const english = useLanguage() === 'en'
  const [mode, setMode] = useState<TravelMode>('walk')
  const [destination, setDestination] = useState('')
  const [victim, setVictim] = useState('')
  const [weaponIndex, setWeaponIndex] = useState(0)
  const [itemChoice, setItemChoice] = useState('')
  const control = order.control
  const creature = board.enemies.find(enemy => enemy.id === marker.enemyId)
  const hero = marker.heroId !== undefined ? heroes[marker.heroId - 1] : undefined
  const names = heroes.map(hero => hero?.name ?? '')
  const name = castTargetName(board, marker, names)
  const rules = hero ? movementRules(hero) : tokenMovementRules(board, marker)
  const step: CombatStep | undefined = rules && {
    actor: marker.heroId ?? marker.id, token: creature ? true : undefined, round: board.time.round, dragGrip: marker.grip ? true : undefined,
    from: { x: marker.x, y: marker.y }, rules, smallHeroes: heroes.flatMap((hero, index) => hero?.small ? [index + 1] : []),
  }
  const motionModes = step ? combatTravelModes.flatMap(mode => {
    const cells = mesmerDestinations(board, movement, step, mode, spellSpeed(speeds, marker.id), !!control)
    return cells.length ? [{ mode, cells }] : []
  }) : []
  const active = motionModes.find(entry => entry.mode === mode) ?? motionModes[0]
  const cellKey = ({ x, y }: { x: number; y: number }) => x + ',' + y
  const cell = active?.cells.find(cell => cellKey(cell) === destination)
  const living = new Set(heroes.flatMap((hero, index) => (hero?.hp ?? 0) > 0 ? [index + 1] : []))
  const attackChoices = board.tokens.flatMap<{ token: GmToken; weapons?: AttackPlan[]; creature?: ReturnType<typeof compelledCreatureAttacks>;
    breath?: NonNullable<ReturnType<typeof compelledDragonBreath>> }>(token => {
    if (control !== undefined && token.heroId === control) return []
    const target = token.heroId !== undefined ? heroes[token.heroId - 1] : undefined
    if (creature) {
      if (token.heroId !== undefined && !(target?.hp ?? 0)) return []
      const attacks = compelledCreatureAttacks(board, creature, token, opposition, movement, target)
      const currentBreath = compelledDragonBreath(board, opposition, creature, token, dragonBreath, living, movement)
      const breath = control !== undefined && currentBreath?.targets.includes(control) ? undefined : currentBreath
      return attacks.length || breath ? [{ token, creature: attacks, breath }] : []
    }
    if (!hero?.inventory || !target) return []
    const weapons = heroMesmerAttackOptions(board, marker, token, hero.inventory, target, movement)
    return weapons.length ? [{ token, weapons }] : []
  })
  const chosen = attackChoices.find(choice => choice.token.id === Number(victim))
  const weapon = chosen?.weapons?.[weaponIndex]
  const creatureAttack = chosen?.creature?.[weaponIndex]
  const breath = chosen?.breath && weaponIndex === chosen.creature?.length ? chosen.breath : undefined
  const orderAttack = () => {
    if (chosen && breath) perform({ kind: 'breath', target: chosen.token.id, key: 'mesmer-' + crypto.randomUUID() })
    else if (chosen && (weapon || creatureAttack)) perform({ kind: 'attack', target: chosen.token.id, key: 'mesmer-' + crypto.randomUUID(), heroPlan: weapon, creatureAttack: creatureAttack?.id })
  }
  const drops = board.tokens.length < gmLimits.tokens ? mesmerDrops(creature, hero?.inventory) : []
  const pickups = (creature || hero?.inventory && !hero.conditionIds?.includes('berserk')) ? board.tokens.filter(token =>
    !!token.item && mesmerPickup(board, marker, token, movement)
    && !objectHolds?.some(hold => hold.token === token.id && !hold.outsideArea)
    && (!hero?.inventory || !!changeMesmerInventory(hero.inventory, token.item, 1))) : []
  const dropKey = (item: typeof drops[number]) => 'drop:' + itemKey({ ...item, quantity: 1 })
  const drop = drops.find(item => dropKey(item) === itemChoice)
  const pickup = pickups.find(marker => 'pickup:' + marker.id === itemChoice)
  const itemName = (item: typeof drops[number]) => {
    const gear = itemById.get(item.id)!
    const metal = item.metal && metalById.get(item.metal)
    return t(gear.name, gear.original) + (metal ? ' · ' + metal.name : '')
  }
  const modeNames: Record<TravelMode, [string, string]> = {
    walk: ['Caminhada', 'Walk'], jump: ['Salto', 'Jump'], climb: ['Escalada', 'Climb'], swim: ['Natação', 'Swim'],
    fly: ['Voo', 'Fly'], glide: ['Planar', 'Glide'], cling: ['Aderência', 'Cling'], phase: ['Atravessar', 'Phase'], blink: ['Teletransporte', 'Blink'],
  }
  const perform = (decision: MesmerDecision) => void send({ type: 'mesmerAction', token: marker.id, source: order.source, decision })
  const title = control ? t('Dominação', 'Control') : t('Hipnotista', 'Mesmer')
  return <section className="solo-opposition-body solo-mesmer" aria-label={title}>
    <p><strong>{name} · {title}</strong></p>
    {active && <div className="solo-attack-fields">
      {motionModes.length > 1 && <label className="field">{t('Movimento', 'Movement')}
        <select value={active.mode} onChange={event => { setMode(event.currentTarget.value as TravelMode); setDestination('') }}>
          {motionModes.map(({ mode }) => <option key={mode} value={mode}>{t(...modeNames[mode])}</option>)}
        </select>
      </label>}
      <label className="field">{control ? t('Destino', 'Destination') : t('Destino · até metade da Velocidade', 'Destination · up to half Speed')}
        <select value={cell ? destination : ''} onChange={event => setDestination(event.currentTarget.value)}>
          <option value="">{t('Escolha um quadrado', 'Choose a square')}</option>
          {active.cells.map(cell => <option key={cellKey(cell)} value={cellKey(cell)}>{cell.x + 1}, {cell.y + 1} · {formatDistance(cell.cost, english)}</option>)}
        </select>
      </label>
      <button type="button" className="button" disabled={saving || !cell}
        onClick={() => { if (step && cell) perform({ kind: 'move', step: { ...step, mode: active.mode, to: { x: cell.x, y: cell.y } } }) }}>
        {t('Mover alvo', 'Move target')}
      </button>
    </div>}
    {!!attackChoices.length && <div className="solo-attack-fields">
      <label className="field">{t('Alvo do ataque', 'Attack target')}
        <select value={chosen ? victim : ''} onChange={event => { setVictim(event.currentTarget.value); setWeaponIndex(0) }}>
          <option value="">{t('Escolha o alvo', 'Choose a target')}</option>
          {attackChoices.map(({ token: target }) => <option key={target.id} value={target.id}>{target.id === marker.id ? t('A si mesmo', 'Themself') : castTargetName(board, target, names)}</option>)}
        </select>
      </label>
      {chosen?.creature && <label className="field">{t('Ataque da criatura', 'Creature attack')}
        <select value={creatureAttack || breath ? weaponIndex : ''} onChange={event => setWeaponIndex(Number(event.currentTarget.value))}>
          {chosen.creature.map((attack, index) => <option key={attack.id} value={index}>{t(...attack.label)}</option>)}
          {chosen.breath && <option value={chosen.creature.length}>{chosen.breath.kind === 'prepare' ? t('Preparar sopro', 'Prepare breath')
            : chosen.breath.area.acid ? t('Exalar ácido', 'Breathe acid') : t('Exalar fogo', 'Breathe fire')}</option>}
        </select>
      </label>}
      {chosen?.weapons && <label className="field">{t('Arma', 'Weapon')}
        <select value={weaponIndex} onChange={event => setWeaponIndex(Number(event.currentTarget.value))}>
          {chosen.weapons.map((plan, index) => <option key={index} value={index}>{t(...plan.weaponName)} · {t(...attackSkillName(plan.skill))}</option>)}
        </select>
      </label>}
      {breath && <p>{t('Na área do sopro', 'In the breath area')} · {[
        ...breath.targets.map(id => names[id - 1]),
        ...breath.creatures.map(id => board.enemies.find(enemy => enemy.id === id)?.name),
      ].filter(Boolean).join(', ')}</p>}
      <button type="button" className="button" disabled={saving || !weapon && !creatureAttack && !breath} onClick={orderAttack}>
        {control && chosen?.token.id === marker.id ? t('Dar ordem e encerrar Dominação', 'Give order and end Control') : t('Ordenar ataque', 'Order attack')}
      </button>
    </div>}
    {(drops.length > 0 || pickups.length > 0) && <div className="solo-attack-fields">
      <label className="field">{t('Item', 'Item')}
        <select value={drop || pickup ? itemChoice : ''} onChange={event => setItemChoice(event.currentTarget.value)}>
          <option value="">{t('Escolha um item', 'Choose an item')}</option>
          {!!drops.length && <optgroup label={t('Largar', 'Drop')}>
            {drops.map(item => <option value={dropKey(item)} key={dropKey(item)}>{itemName(item)}</option>)}
          </optgroup>}
          {!!pickups.length && <optgroup label={t('Apanhar', 'Pick up')}>
            {pickups.map(marker => <option value={'pickup:' + marker.id} key={marker.id}>{itemName(marker.item!)}</option>)}
          </optgroup>}
        </select>
      </label>
      <button type="button" className="button" disabled={saving || !drop && !pickup}
        onClick={() => { if (drop) perform({ kind: 'drop', item: drop }); else if (pickup) perform({ kind: 'pickup', target: pickup.id }) }}>
        {drop ? t('Largar item', 'Drop item') : pickup ? t('Apanhar item', 'Pick up item') : t('Confirmar item', 'Confirm item')}
      </button>
    </div>}
    <div className="solo-actions">
      {attack && <button type="button" className="button" disabled={saving} onClick={attack}>{t('Atacar uma criatura', 'Attack a creature')}</button>}
      {control && <button type="button" className="button" disabled={saving} onClick={() => perform({ kind: 'wait' })}>
        {t('Ordenar que espere', 'Order target to wait')}</button>}
      <button type="button" className="text-button" disabled={saving} onClick={() => perform({ kind: 'release' })}>
        {control ? t('Encerrar Dominação', 'End Control') : t('Dispensar controle', 'Release control')}
      </button>
    </div>
  </section>
}
