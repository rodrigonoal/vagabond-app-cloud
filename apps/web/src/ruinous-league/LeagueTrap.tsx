import { StudyRoll } from './StudyRoll'
import Button from '@mui/material/Button'
import { useEffect, useRef, useState } from 'react'
import { deriveCharacter } from '@vagabond/domain/character'
import { feetPerSquare, formatDistance } from '@vagabond/domain/distance'
import { itemById, metalById } from '@vagabond/domain/gear'
import { DiceResults } from '../sheet/DiceResults'
import { displayName, useLanguage, useT } from '../sheet/language'
import { acidTrapEquipment, explorationTrapProfile, trapCheckPassed, trapProtection } from './exploration-traps'
import type { TrapCommand, TrapReceipt } from './exploration-traps'
import type { PartySave } from './party-save'

function useTrapDamageType(type: TrapReceipt['damageType']) {
  const t = useT()
  return type && {
    acid: t('Ácido', 'Acid'), blunt: t('Contusão', 'Blunt'), cold: t('Frio', 'Cold'), fire: t('Fogo', 'Fire'),
    magic: t('Magia', 'Magic'), pierce: t('Perfuração', 'Piercing'), poison: t('Veneno', 'Poison'),
    shock: t('Choque', 'Shock'), slash: t('Corte', 'Slashing'),
  }[type]
}

export function LeagueTrap({ party, submit }: { party: PartySave; submit: (command: TrapCommand) => boolean }) {
  const t = useT()
  const language = useLanguage()
  const [pickedGear, setPickedGear] = useState('')
  const panel = useRef<HTMLElement>(null)
  const [approaching, setApproaching] = useState(() => !!party.exploration?.trap?.floor && !party.exploration.trap.check)
  // Follow the shared scene's real traversal, including its speed and reduced motion.
  // Restored checks have no traversal. Cancelling a visual never cancels the Save.
  useEffect(() => {
    if (!approaching) return
    let cancelled = false
    const frame = requestAnimationFrame(() => {
      const room = panel.current?.closest('.league-combat-layout')
      const trips = room?.getAnimations?.({ subtree: true }).filter(animation => animation.id === 'gm-traversal') ?? []
      void Promise.allSettled(trips.map(trip => trip.finished)).then(() => {
        if (!cancelled) setApproaching(false)
      })
    })
    return () => { cancelled = true; cancelAnimationFrame(frame) }
  }, [approaching])
  useEffect(() => {
    if (approaching) return
    const target = panel.current?.querySelector<HTMLElement>('[data-league-response]')
      ?? panel.current?.querySelector<HTMLButtonElement>('button:not(:disabled)')
    target?.focus({ preventScroll: true })
  }, [approaching, party.exploration?.trap?.check])
  const profile = explorationTrapProfile(party)
  const type = useTrapDamageType(profile?.hazard.damageType ?? 'blunt')
  if (!profile) return null
  const { hazard } = profile
  const { weak, armor, resisted, reduction, immuneToTrap, protection } = trapProtection(profile)
  const room = party.exploration
  const source = room?.rooms.find(area => area.id === room.current)?.tokens.find(token => token.id === room.trap?.token)
  const check = party.exploration?.trap?.check
  const luck = profile.actor.combat?.luck ?? 0
  const detect = !!profile.hazard.pitfall
  const save = detect ? t('Detecção', 'Detect') : {
    reflex: t('Reflexo', 'Reflex'),
    fortitude: t('Fortitude', 'Fortitude'),
    will: t('Vontade', 'Will'),
  }[profile.hazard.save ?? 'reflex']
  const critical = check?.groups[0].dice[0][0] === 20
  const passed = check && trapCheckPassed(check, profile.difficulty)
  const effect = immuneToTrap ? t('Imune', 'Immune')
    : hazard.gas ? t('Gás · Enjoado · Cd4 por Rodada', 'Gas · Sickened · Cd4 per Round')
    : detect ? t('Fosso · queda de 1d6 quadrados', 'Pit · fall 1d6 squares')
    : [
      type + ' · ' + ((hazard.count ?? 1) + Number(weak)) + 'd' + hazard.die,
      armor ? t('Armadura −', 'Armor −') + armor : t('Armadura 0', 'Armor 0'),
      !!resisted && t('Poção +2 já incluída', 'Potion +2 included'),
      !!reduction && t('Redução −', 'Reduction −') + reduction,
      protection.half && t('Resistência a dano ½', 'Damage resistance ½'),
      hazard.gearLoss && t('ou perder equipamento', 'or lose gear'),
    ].filter(Boolean).join(' · ')
  const equipment = acidTrapEquipment(party, profile)
  const picked = equipment.find(({ line }) => line.key === pickedGear)
  const current = picked && deriveCharacter(profile.hero.choices).gear
  const after = picked && deriveCharacter({ ...profile.hero.choices, ...picked.patch }).gear
  return <section ref={panel} className="league-combat-controls league-decision" aria-label={t('Armadilha acionada', 'Trap triggered')}>
    <h3>{t('Armadilha acionada', 'Trap triggered')}</h3>
    {party.exploration?.trap?.fromDisarm && <p>{t('A tentativa de desarme falhou.', 'The disarm attempt failed.')}</p>}
    {source && <small>{profile.floor ? t('Piso', 'Floor') : t('Recipiente', 'Container')} · {source.x + 1}, {source.y + 1}</small>}
    <p>{profile.actor.name} · {profile.actor.hp} {t('PV', 'HP')} · {save} {profile.difficulty} · {t('Sorte', 'Luck')} {luck}</p>
    {approaching ? <Button onClick={() => setApproaching(false)}>{t('Mostrar teste', 'Show check')}</Button> : <>
      {(!passed || hazard.halfOnSave && !critical) && <p>{effect}</p>}
      {!check && <small>{profile.edge < 0 && t('Desvantagem · ', 'Hinder · ')}
        {hazard.halfOnSave ? t('Sucesso reduz à metade. Crítico evita o dano.', 'Success halves damage. A critical avoids it.')
          : t('Sucesso evita o efeito.', 'Success avoids the effect.')}</small>}
      {check && <>
        <DiceResults result={check} />
        <strong role="status" tabIndex={-1} data-league-response={!passed || hazard.halfOnSave && !critical || undefined}>{critical ? t('Crítico · evita a armadilha', 'Critical · avoids the trap')
          : passed ? hazard.halfOnSave ? t('Sucesso · metade do dano', 'Success · half damage') : t('Sucesso · evita a armadilha', 'Success · avoids the trap')
          : !luck ? t('Falha · sem Sorte', 'Failure · no Luck') : t('Falha · confirme ou use Sorte para rerrolar', 'Failure · confirm or spend Luck to reroll')}</strong>
      </>}
      <div className="league-party-actions">
        {check ? <>
          <Button disabled={!luck} onClick={() => submit({ kind: 'trap-roll', choice: 'reroll-d20' })}>
            {t('Rerrolar d20 · 1 Sorte', 'Reroll d20 · 1 Luck')}</Button>
          {check.groups[0].edge && <Button disabled={!luck} onClick={() => submit({ kind: 'trap-roll', choice: 'reroll-d6' })}>
            {t('Rerrolar d6 · 1 Sorte', 'Reroll d6 · 1 Luck')}</Button>}
          <Button variant="contained" data-league-response={passed && (!hazard.halfOnSave || critical) || undefined}
            onClick={() => submit({ kind: 'trap-resolve', ...(critical && { takeLuck: true as const }) })}>
            {critical ? t('Confirmar e ganhar 1 Sorte', 'Confirm and gain 1 Luck')
              : equipment.length ? t('Sofrer dano de ácido', 'Take acid damage')
                : detect ? t('Confirmar Detecção', 'Confirm Detect') : t('Confirmar Resistência', 'Confirm Save')}</Button>
        </> : <>
          <Button variant="contained" onClick={() => submit({ kind: 'trap-roll', choice: 'roll' })}>
            {detect ? t('Rolar Detecção', 'Roll Detect') : t('Rolar Resistência', 'Roll Save')}</Button>
          <StudyRoll hero={profile.hero} edge={profile.edge} roll={() => submit({ kind: 'trap-roll', choice: 'study' })} />
          <Button disabled={!luck || profile.edge > 0} onClick={() => submit({ kind: 'trap-roll', choice: 'favor' })}>
            {profile.edge < 0 ? t('Reduzir Desvantagem · 1 Sorte', 'Reduce Hinder · 1 Luck')
              : t('Obter Vantagem · 1 Sorte', 'Gain Favor · 1 Luck')}</Button>
        </>}
      </div>
      {!!equipment.length && <>
        <label className="field">{t('Equipamento para sacrificar', 'Equipment to sacrifice')}
          <select value={picked?.line.key ?? ''} onChange={(event) => setPickedGear(event.target.value)}>
            <option value="">{t('Selecione um item', 'Select an item')}</option>
            {equipment.map(({ line }) => <option key={line.key} value={line.key}>
              {displayName(language, line.item)}{line.metal && ` · ${displayName(language, line.metal)}`} · ×{line.carried}
            </option>)}
          </select>
        </label>
        {picked && current && after && <small role="status">
          {t('Na mochila', 'Carried')} {picked.line.carried} → {picked.line.carried - 1}
          {' · '}{t('Carga', 'Load')} {current.occupied}/{current.capacity} → {after.occupied}/{after.capacity}
          {after.hands !== current.hands && ' · ' + t('Mãos', 'Hands') + ' ' + current.hands + ' → ' + after.hands}
          {after.armorRating !== current.armorRating && ' · ' + t('Armadura', 'Armor') + ' ' + current.armorRating + ' → ' + after.armorRating}
        </small>}
        <Button variant="outlined" disabled={!picked} onClick={() => {
          if (picked && submit({ kind: 'trap-resolve', loseGear: picked.line.key })) setPickedGear('')
        }}>{t('Perder um item', 'Lose one item')}</Button>
      </>}
    </>}
  </section>
}

export function LeagueTrapResult({ receipt, name }: { receipt?: TrapReceipt; name?: string }) {
  const t = useT()
  const language = useLanguage()
  const damageType = useTrapDamageType(receipt?.damageType)
  if (!receipt) return null
  const depth = receipt.depth && formatDistance(receipt.depth * feetPerSquare, language === 'en', true)
  const lost = receipt.gearLost
  const item = lost && itemById.get(lost.id)
  const metal = lost?.metal && metalById.get(lost.metal)
  const result = lost ? t('Equipamento perdido', 'Equipment lost') + ` · ${item ? displayName(language, item) : lost.name}${metal ? ` · ${displayName(language, metal)}` : ''}`
    : depth ? t(`Queda de ${depth} · ${receipt.lost} PV perdidos`, `${depth} fall · ${receipt.lost} HP lost`)
    : receipt.sickened ? t('O gás deixou o herói Enjoado · Cd4 por Rodada.', 'The gas Sickened the Hero · Cd4 per Round.')
    : receipt.immune ? t('O herói é imune ao efeito da armadilha.', 'The Hero is immune to the trap’s effect.')
    : receipt.passed && !receipt.half ? t('O herói evitou a armadilha.', 'The Hero avoided the trap.')
      : receipt.half ? t(`Resistência bem-sucedida · ${receipt.lost} PV perdidos`, `Successful Save · ${receipt.lost} HP lost`)
        : t(`Armadilha · ${receipt.lost} PV perdidos`, `Trap · ${receipt.lost} HP lost`)
  return <p role="status">{name && <strong>{name} · </strong>}<span>{result}{damageType && ` · ${damageType}`}</span></p>
}
