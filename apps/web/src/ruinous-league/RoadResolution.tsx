import { gainLuckLabel, knackLabel } from './critical-label'
import { StudyRoll } from './StudyRoll'
import { useState } from 'react'
import Button from '@mui/material/Button'
import { deriveCharacter } from '@vagabond/domain/character'
import { currentResources } from '@vagabond/domain/sheet-tracking'
import { DiceResults } from '../sheet/DiceResults'
import { ChoiceField, ChoiceOption, Selection } from '../sheet/Selection'
import { useT } from '../sheet/language'
import type { PartySave } from './party-save'
import { canForage, claimRoadFind, resolveRoadCheck, roadCheckData, roadCheckPasses, roadCheckMark, roadFindYield, rollRoadCheck } from './road-rules'
import type { RoadCritical } from './road-rules'
import type { RoadFind } from './road-state'
import '../sheet/quick-dice.css'

type RoadResolutionProps = { party: PartySave; save: (party: PartySave) => boolean }

function FoundSupplies({ party, save, find }: RoadResolutionProps & { find: RoadFind }) {
  const t = useT()
  const total = roadFindYield(find)
  const [quantity, setQuantity] = useState(total)
  const [hero, setHero] = useState(find.hero)
  const recipients = party.heroes.filter((entry) => canForage(entry))
  const rations = claimRoadFind(party, { hero, kind: 'rations', quantity })
  const materials = claimRoadFind(party, { hero, kind: 'materials', quantity })
  const recipient = recipients.find(entry => entry.id === hero)
  const load = (state?: PartySave) => {
    const member = state?.heroes.find(entry => entry.id === hero)
    if (!member) return '—'
    const gear = deriveCharacter(member.choices).gear
    return (gear.occupied ?? '—') + '/' + (gear.capacity ?? '—')
  }
  const leave = () => {
    const next = claimRoadFind(party)
    if (next) save(next)
  }
  return <section className="league-road-check" aria-label={t('Achado da coleta', 'Foraged supplies')}>
    <div className="league-party-actions">
      <h3>{t('Achado da coleta', 'Foraged supplies')}</h3>
      <DiceResults result={{ capped: false, groups: [{ sides: 6, dice: [[find.face]] }] }} />
    </div>
    <p>{t(`${total} ${total === 1 ? 'ração' : 'rações'} ou materiais no valor de ${total * 5} pratas.`,
      `${total} ${total === 1 ? 'ration' : 'rations'} or materials worth ${total * 5} silver.`)} {find.doubled && t('Achado dobrado pelo crítico.', 'Critical doubled the find.')}</p>
    <div className="league-find-fields">
      {recipients.length > 1 && <ChoiceField label={t('Quem vai carregar?', 'Who will carry it?')}>
        <Selection value={String(hero)} onChange={(value) => setHero(Number(value))}>
          {recipients.map((entry) => <ChoiceOption key={entry.id} value={String(entry.id)}>
            {entry.choices.name.trim() || t('Herói sem nome', 'Unnamed Hero')}
          </ChoiceOption>)}
        </Selection>
      </ChoiceField>}
      {total > 1 && <ChoiceField label={t('Quantidade a levar', 'Amount to take')}>
        <Selection value={String(quantity)} onChange={(value) => setQuantity(Number(value))}>
          {Array.from({ length: total }, (_, index) => <ChoiceOption key={index + 1} value={String(index + 1)}>{index + 1}</ChoiceOption>)}
        </Selection>
      </ChoiceField>}
    </div>
    <p>{recipient?.choices.name} · {t('Carga', 'Load')} {load(party)}<br />
      {t('Com rações', 'With rations')} {load(rations)} · {t('Com materiais', 'With materials')} {load(materials)}</p>
    {(!rations || !materials) && <p className="quiet">{t('Escolha um herói com espaço ou leve uma quantidade menor.', 'Choose a Hero with space or take a smaller amount.')}</p>}
    {quantity < total && <p className="quiet">{t('O restante fica na estrada.', 'The rest stays behind.')}</p>}
    <div className="league-party-actions">
      <Button variant="outlined" disabled={!rations} onClick={() => rations && save(rations)}>{t('Levar rações', 'Take rations')}</Button>
      <Button variant="outlined" disabled={!materials} onClick={() => materials && save(materials)}>
        {t(`Levar materiais · ${quantity * 5} pratas`, `Take materials · ${quantity * 5} silver`)}
      </Button>
      <Button onClick={leave}>{t('Deixar achado', 'Leave the find')}</Button>
    </div>
  </section>
}

export function RoadResolution({ party, save }: RoadResolutionProps) {
  const t = useT()
  const pending = party.road?.pending
  const check = pending?.checks[0]
  const hero = party.heroes.find(({ id }) => id === check?.hero)
  if (pending?.find) return <FoundSupplies key={pending.find.hero} party={party} save={save} find={pending.find} />
  if (!check || !hero) return null
  const { sheet, armor, difficulty, unable, criticalAt } = roadCheckData(hero, check.kind)
  const luck = currentResources(sheet, hero.choices.tracking).luck ?? 0
  const name = hero.choices.name.trim() || t('Herói sem nome', 'Unnamed Hero')
  const label = check.kind === 'survival' || check.kind === 'forage' ? t('Sobrevivência', 'Survival')
    : check.kind === 'reflex' ? t('Reflexo', 'Reflex') : t('Fortitude', 'Endure')
  const roll = (spend: Parameters<typeof rollRoadCheck>[1]) => {
    const next = rollRoadCheck(party, spend)
    if (next) save(next)
  }
  const resolve = (critical?: RoadCritical) => {
    const next = resolveRoadCheck(party, critical)
    if (next) save(next)
  }
  const face = check.face
  const crit = (face ?? 0) >= criticalAt
  const passed = roadCheckPasses(check, difficulty)
  const goal = roadCheckMark(check, passed)
  const canAvoid = crit && !passed && (check.kind === 'reflex' || check.kind === 'endure')
  return <section className="league-road-check" aria-label={check.kind === 'forage' ? t('Coleta em resolução', 'Resolving a forage')
    : t('Complicação em resolução', 'Resolving a complication')}>
    <h3>{check.kind === 'forage' && t('Coleta · ', 'Forage · ')}{name} · {label} {difficulty ?? '—'} · {t('Sorte', 'Luck')} {luck}</h3>
    {check.kind === 'reflex' && <p>{t('Perigo', 'Hazard')} {party.road?.last?.harm ?? '—'} · {t('Armadura', 'Armor')} {armor ?? '—'}
      {' · '}{t('PV', 'HP')} {currentResources(sheet, hero.choices.tracking).hp ?? '—'}</p>}
    <p>{check.kind === 'forage' ? t('Sucesso: encontre rações ou materiais.', 'Success: find rations or materials.')
      : check.kind === 'survival' ? t('Falha: o grupo volta ao ponto de partida desta Jornada.', 'Failure: the party returns to the start of this Shift.')
      : check.kind === 'reflex' ? t('Falha: dano ambiental de Contusão.', 'Failure: environmental Blunt damage.')
        : t('Falha: 1 Fadiga pela temperatura extrema.', 'Failure: 1 Fatigue from extreme temperature.')}</p>
    {!unable && face === undefined && check.edge !== 0 && <small className="quiet">{check.edge === 1 ? t('Vantagem', 'Favor') : t('Desvantagem', 'Hinder')}</small>}
    {unable ? <>
      <p>{t('Incapacitado · falha automática em Reflexo, sem rolagem.', 'Incapacitated · Reflex fails automatically without a roll.')}</p>
      <Button variant="contained" onClick={() => resolve()}>{t('Aplicar consequência', 'Apply consequence')}</Button>
    </> : face === undefined ? <div className="league-party-actions">
      <Button variant="contained" onClick={() => roll('none')}>{t('Rolar teste', 'Roll Check')}</Button>
      <StudyRoll hero={hero} edge={check.edge} roll={() => roll('study')} />
      <Button disabled={!luck || check.edge === 1} onClick={() => roll('favor')}>
        {check.edge === -1 ? t('Gastar 1 Sorte para cancelar Desvantagem', 'Spend 1 Luck to cancel Hinder')
          : t('Gastar 1 Sorte para obter Vantagem', 'Spend 1 Luck for Favor')}
      </Button>
    </div> : <>
      <DiceResults result={{ capped: false, groups: [{ sides: 20, dice: [[face]], ...(check.edgeFace !== undefined && {
        edge: { kind: check.edge === 1 ? 'favor' : 'hinder', faces: [check.edgeFace] },
      }) }] }} />
      <p role="status">{crit ? t('Crítico', 'Critical') : passed ? t('Sucesso', 'Success') : t('Falha', 'Failure')}</p>
      {goal && party.expedition && !party.expedition.marks.includes(goal) && <small className="league-goal-hint">
        {canAvoid ? t('Se escolher Sorte e aceitar a falha', 'If you choose Luck and accept the failure')
          : goal === 'failed' ? t('Se aceitar a falha', 'If you accept the failure')
            : t('Se mantiver o sucesso com Desvantagem', 'If you keep the Hindered success')}
        {t(' · +1 XP por herói em Llerirell', ' · +1 XP per Hero in Llerirell')}
      </small>}
      <div className="league-party-actions">
        <Button disabled={!luck} onClick={() => roll('reroll')}>{t('Rerrolar d20 · 1 Sorte', 'Reroll d20 · 1 Luck')}</Button>
        {check.edgeFace !== undefined && <Button disabled={!luck} onClick={() => roll('edge')}>{t('Rerrolar d6 · 1 Sorte', 'Reroll d6 · 1 Luck')}</Button>}
        {crit ? <>
          <Button variant="contained" onClick={() => resolve('luck')}>{gainLuckLabel(t, hero)}</Button>
          {(canAvoid || check.kind === 'forage') && knackLabel(t, hero) && <small>{t('Outros benefícios', 'Other benefits')}{knackLabel(t, hero)}</small>}
          {check.kind === 'forage' && <Button disabled={!passed} onClick={() => resolve('forage')}>{t('Dobrar o achado', 'Double the find')}</Button>}
          {(check.kind === 'reflex' || check.kind === 'endure') && <Button onClick={() => resolve('save')}>{t('Evitar os efeitos', 'Avoid the effects')}</Button>}
        </> : <Button variant="contained" onClick={() => resolve()}>{t('Aplicar resultado', 'Apply result')}</Button>}
      </div>
    </>}
  </section>
}
