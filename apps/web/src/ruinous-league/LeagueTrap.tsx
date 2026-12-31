import { StudyRoll } from './StudyRoll'
import Button from '@mui/material/Button'
import { useState } from 'react'
import { feetPerSquare, formatDistance } from '@vagabond/domain/distance'
import { itemById, metalById } from '@vagabond/domain/gear'
import { DiceResults } from '../sheet/DiceResults'
import { displayName, useLanguage, useT } from '../sheet/language'
import { acidTrapEquipment, explorationTrapProfile } from './exploration-traps'
import type { TrapCommand, TrapReceipt } from './exploration-traps'
import type { PartySave } from './party-save'

export function LeagueTrap({ party, submit }: { party: PartySave; submit: (command: TrapCommand) => boolean }) {
  const t = useT()
  const language = useLanguage()
  const [pickedGear, setPickedGear] = useState('')
  const profile = explorationTrapProfile(party)
  if (!profile) return null
  const check = party.exploration?.trap?.check
  const luck = profile.actor.combat?.luck ?? 0
  const detect = !!profile.hazard.pitfall
  const save = detect ? t('Detecção', 'Detect') : {
    reflex: t('Reflexo', 'Reflex'),
    fortitude: t('Fortitude', 'Fortitude'),
    will: t('Vontade', 'Will'),
  }[profile.hazard.save ?? 'reflex']
  const critical = check?.groups[0].dice[0][0] === 20
  const equipment = acidTrapEquipment(party, profile)
  const picked = equipment.find(({ line }) => line.key === pickedGear)
  return <section className="league-combat-controls" aria-label={t('Armadilha acionada', 'Trap triggered')}>
    <h3>{t('Armadilha acionada', 'Trap triggered')}</h3>
    {party.exploration?.trap?.fromDisarm && <p>{t('A tentativa de desarme falhou.', 'The disarm attempt failed.')}</p>}
    <p>{profile.actor.name} · {save} {profile.difficulty}</p>
    {check && <DiceResults result={check} />}
    <div className="league-party-actions">
      {check ? <>
        <Button disabled={!luck} onClick={() => submit({ kind: 'trap-roll', choice: 'reroll-d20' })}>
          {t('Rerrolar d20 · 1 Sorte', 'Reroll d20 · 1 Luck')}</Button>
        {check.groups[0].edge && <Button disabled={!luck} onClick={() => submit({ kind: 'trap-roll', choice: 'reroll-d6' })}>
          {t('Rerrolar d6 · 1 Sorte', 'Reroll d6 · 1 Luck')}</Button>}
        <Button variant="contained" onClick={() => submit({ kind: 'trap-resolve', ...(critical && { takeLuck: true as const }) })}>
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
      <Button variant="outlined" disabled={!picked} onClick={() => {
        if (picked && submit({ kind: 'trap-resolve', loseGear: picked.line.key })) setPickedGear('')
      }}>{t('Perder um item', 'Lose one item')}</Button>
    </>}
  </section>
}

export function LeagueTrapResult({ receipt }: { receipt?: TrapReceipt }) {
  const t = useT()
  const language = useLanguage()
  if (!receipt) return null
  const damageType = receipt.damageType && {
    acid: t('Ácido', 'Acid'), blunt: t('Contusão', 'Blunt'), cold: t('Frio', 'Cold'), fire: t('Fogo', 'Fire'),
    magic: t('Magia', 'Magic'), pierce: t('Perfuração', 'Piercing'), poison: t('Veneno', 'Poison'),
    shock: t('Choque', 'Shock'), slash: t('Corte', 'Slashing'),
  }[receipt.damageType]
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
  return <p role="status">{result}{damageType && ` · ${damageType}`}</p>
}
