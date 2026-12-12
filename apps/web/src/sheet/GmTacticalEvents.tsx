import { ChoiceField, ChoiceOption, Selection } from './Selection'
import { useId, useState } from 'react'
import { Dices, Plus } from 'lucide-react'
import { gmActionConsequences } from '@vagabond/domain/gm-resolution'
import type { GmTacticalAction } from '@vagabond/domain/gm-action-range'
import { gmCountdownFace, gmFinishEffect, gmMoraleStatus, gmRecordMorale, gmStepCountdown } from '@vagabond/domain/gm-tactical-events'
import { gmCountdownFaces, gmEffectTimings, gmLimits, nextGmId, patchGmEnemy } from '@vagabond/domain/gm-table'
import type { EncounterEdit, GmCountdownFace, GmEffectTiming, GmEncounter, GmEnemy, GmHero, GmTimedEffect } from '@vagabond/domain/gm-table'
import { statusRules } from '@vagabond/rulebook/status'
import { gmRules, gmRuleTables } from '@vagabond/rulebook/gm-rules'
import { MechanicalText } from './MechanicalText'
import { GmInspectorSection } from './GmParticipantInspector'
import { PlayDialog } from './PlayDialog'
import { openQuickDice } from './QuickDiceRoller'
import { useLanguage, useT } from './language'

function CountdownRoll({ die, apply, end }: { die: GmCountdownFace; apply: (face: number) => void; end?: () => void }) {
  const t = useT()
  return <form className="gm-tactical-roll" onSubmit={(event) => {
    event.preventDefault()
    const form = event.currentTarget
    const face = Number(new FormData(form).get('face'))
    if (!Number.isInteger(face) || face < 1 || face > die) return
    apply(face)
    form.reset()
  }}>
    <div className="gm-inspector-roll">
      <label className="field">{t('Face registrada', 'Recorded face')}<input type="number" name="face" min="1" max={die} required /></label>
      <button className="gm-button" type="button" onClick={() => openQuickDice([{ sides: die, count: 1 }])}>
        <Dices size={16} aria-hidden="true" />{t('Abrir dado', 'Open die')} · d{die}
      </button>
    </div>
    <div className="gm-inspector-buttons">
      <button className="gm-button" type="submit">{t('Confirmar Dado Regressivo', 'Confirm Countdown Die')}</button>
      {end && <button className="gm-button" type="button" onClick={end}>{t('Encerrar efeito', 'End effect')}</button>}
    </div>
  </form>
}

function GmTacticalMorale({ encounter, enemy, edit }: { encounter: GmEncounter; enemy: GmEnemy; edit: EncounterEdit }) {
  const t = useT()
  const [damageFree, setDamageFree] = useState(false)
  const { group, prior, target, triggers, guaranteed } = gmMoraleStatus(encounter, enemy, damageFree)
  const resolved = (prior?.passes ?? 0) >= 3
  const reason = {
    'first-fall': t('Primeira morte do grupo', 'First death in the group'),
    'half-hp': t('Abaixo da metade dos PV', 'Below half HP'),
    'half-disabled': t('Metade do grupo incapacitada', 'Half of the group is incapacitated'),
    leader: t('Perda do líder', 'Leader lost'),
    'damage-free': t('Rodada sem dano causado pelo grupo', 'Group dealt no damage during the round'),
  }
  const record = (roll?: number) => {
    edit((current) => {
      const live = current.enemies.find(({ id }) => id === enemy.id)
      return live ? gmRecordMorale(current, live, damageFree, roll) : current
    }, true, t('Teste de Moral', 'Morale Check'))
    setDamageFree(false)
  }
  return <GmInspectorSection title={t('Moral', 'Morale')} meta={triggers.length > 0 && !resolved && target !== undefined
    ? t('Teste pendente', 'Check pending') : undefined}>
    <div className="gm-tactical-advice gm-event-group">
      {target !== undefined && !resolved && triggers.length > 0 && <p className="gm-tactical-note" data-tone="attention">
        <strong>{t('Teste de Moral', 'Morale check')} · 2d6 ≤ {target}</strong>
      </p>}
      {target !== undefined && !resolved && !triggers.length && <p className="gm-tactical-note">
        {t('Nenhum gatilho de Moral pendente.', 'No pending Morale trigger.')}</p>}
      {group && <small>{t('Grupo', 'Group')} · {group}</small>}
      <label><input type="checkbox" checked={!!enemy.moraleLeader} onChange={(event) => {
        const moraleLeader = event.currentTarget.checked
        edit((current) => patchGmEnemy(current, enemy.id, (entry) => ({ ...entry, moraleLeader })), true, t('Líder do grupo', 'Group leader'))
      }} /> {t('Marcar como líder do grupo', 'Mark as group leader')}</label>
      {target !== undefined && !resolved && <>
        <label><input type="checkbox" checked={damageFree} onChange={(event) => setDamageFree(event.currentTarget.checked)} />
          {' '}{t('O grupo terminou a rodada sem causar dano', 'The group finished the round without dealing damage')}</label>
        {triggers.length ? <>
          <ul className="gm-tactical-targets">{triggers.map((trigger) => <li key={trigger.id}>{reason[trigger.reason]}
            {'name' in trigger && ` · ${trigger.name}`}</li>)}</ul>
          <small>{t('Maior Moral entre os participantes aptos', 'Highest Morale among eligible participants')} · {target}</small>
          {guaranteed && <button className="gm-button" type="button" onClick={() => record()}>
            {t(`Confirmar que os aliados veem ${guaranteed.name}`, `Confirm that allies can see ${guaranteed.name}`)}</button>}
          <form className="gm-tactical-roll" onSubmit={(event) => {
            event.preventDefault()
            const form = event.currentTarget
            record(Number(new FormData(form).get('total')))
            form.reset()
          }}>
            <div className="gm-inspector-roll">
              <label className="field">{t('Total de Moral em 2d6', 'Morale total on 2d6')}<input name="total" type="number" min="2" max="12" required /></label>
              <button type="button" className="gm-button" onClick={() => openQuickDice([{ sides: 6, count: 2 }])}>
                <Dices size={16} aria-hidden="true" />{t('Abrir dados de Moral', 'Open Morale dice')}
              </button>
            </div>
            <button className="gm-button" type="submit">{t('Confirmar Moral', 'Confirm Morale')}</button>
          </form>
        </> : null}
      </>}
      {target === undefined && !resolved && <small>{t('Nenhum participante apto com Moral registrada.', 'No eligible participant with recorded Morale.')}</small>}
      {resolved && <small>{t('Três sucessos. Este grupo luta até a morte.', 'Three passes. This group fights to the death.')}</small>}
      {prior?.last && <output className="gm-resolution-receipt" aria-live="polite">
        {prior.last.roll !== undefined ? `${prior.last.roll} / ${prior.last.target}` : prior.last.leader}
        {' · '}{prior.last.passed ? t('Mantém a posição', 'Holds its ground') : t('Fugir ou se render', 'Retreat or surrender')}
      </output>}
    </div>
    <GmTacticalRetreat />
  </GmInspectorSection>
}

function GmTacticalRetreat() {
  const t = useT()
  const lang = useLanguage() === 'en' ? 1 : 0
  const [total, setTotal] = useState<number>()
  const guidance = gmRules.find(({ id }) => id === 'encontro-reacao')
  const rule = guidance?.paragraphs.find((text) => text[1].startsWith('An accepted surrender'))
  const reaction = total === undefined ? undefined : gmRuleTables.find(({ id }) => id === 'reacao')?.rows
    .find(({ first, last }) => Math.max(2, total) >= first && total <= last)
  return <GmInspectorSection title={t('Retirada e rendição', 'Retreat and surrender')}>
    <div className="gm-tactical-advice">
      <small>{rule?.[lang] ?? t('Um grupo que recua gasta a Ação e o Movimento. Sem perseguição, o combate termina ao fim da rodada. Uma rendição aceita pode encerrar o combate.',
        'A retreating group spends its Action and Move. Without pursuit, combat ends after the round. An accepted surrender can end the fight.')}</small>
      <form className="gm-tactical-roll" onSubmit={(event) => {
        event.preventDefault()
        const data = new FormData(event.currentTarget)
        const result = Number(data.get('roll'))
        if (result >= 2 && result <= 12) setTotal(result + (data.has('influence') ? Number(data.get('presence')) : 0))
      }}>
        <div className="gm-inspector-roll">
          <label className="field">{t('Reação em 2d6', 'Reaction on 2d6')}<input type="number" name="roll" min="2" max="12" required /></label>
          <button type="button" className="gm-button" onClick={() => openQuickDice([{ sides: 6, count: 2 }])}>
            <Dices size={16} aria-hidden="true" />{t('Abrir dados de reação', 'Open reaction dice')}
          </button>
        </div>
        <label><input type="checkbox" name="influence" /> {t('Jogador informou sucesso em Influência', 'Player reported a successful Influence Check')}</label>
        <label className="field">{t('Carisma informado', 'Reported Presence')}<input type="number" name="presence" min="0" max={gmLimits.number} /></label>
        <button type="submit" className="gm-button">{t('Consultar reação', 'Check reaction')}</button>
        {reaction && <output aria-live="polite">{total} · {reaction.result[lang]}</output>}
      </form>
    </div>
  </GmInspectorSection>
}

function GmTacticalRecharge({ enemy, actions, edit }: { enemy: GmEnemy; actions: readonly GmTacticalAction[]; edit: EncounterEdit }) {
  const t = useT()
  const lang = useLanguage() === 'en' ? 1 : 0
  const options = actions.filter((action) => action.recharge)
  const entries = enemy.recharges ?? []
  if (!options.length && !entries.length) return null
  const update = (patch: (current: GmEnemy) => GmEnemy) => edit((current) => patchGmEnemy(current, enemy.id, patch), true, t('Recarga', 'Recharge'))
  const finish = (entry: typeof entries[number], face?: number) => update((current) => {
    const now = current.recharges
    if (!now?.includes(entry)) return current
    const die = face !== undefined && entry.die !== null ? gmStepCountdown(entry.die, face) : undefined
    const recharges = die === undefined ? now.filter((item) => item !== entry)
      : now.map((item) => item === entry ? { ...entry, die, lastRoll: face } : item)
    return { ...current, recharges }
  })
  return <GmInspectorSection title={t('Recargas', 'Recharges')} meta={entries.length || undefined}>
    <div className="gm-tactical-advice">
      {options.map((action) => {
        const entry = entries.find(({ action: id }) => id === action.id)
        const die = gmActionConsequences(action).recharge ?? null
        return <article className="gm-tactical-opposition-row" key={action.id} aria-label={action.names[lang]}>
          <strong>{action.names[lang]} · {entry?.die ? 'Cd' + entry.die : action.recharge}</strong>
          {entry && <small>{t('Ação em recarga', 'Action recharging')}{entry.lastRoll ? ` · ${t('Última face', 'Last face')} ${entry.lastRoll}` : ''}</small>}
          {entry?.die && <CountdownRoll die={entry.die} apply={(face) => finish(entry, face)} />}
          {entry ? <button className="gm-button" type="button" onClick={() => finish(entry)}>{t('Liberar Ação', 'Make Action available')}</button>
            : <button className="gm-button" type="button" onClick={() => update((current) => current.recharges?.some((item) => item.action === action.id)
              ? current : { ...current, recharges: [...current.recharges ?? [], { action: action.id, die }] })}>
              {t('Registrar uso e recarga', 'Record use and recharge')}</button>}
        </article>
      })}
      {entries.filter(({ action }) => !options.some(({ id }) => id === action)).map((entry) => <button key={entry.action} className="gm-button"
        type="button" onClick={() => finish(entry)}>{t('Encerrar recarga registrada', 'Clear recorded recharge')} · {entry.action}</button>)}
    </div>
  </GmInspectorSection>
}

export function GmTacticalEvents<T extends GmHero | GmEnemy>({ participant, change, encounter, edit, enemy, actions }: {
  participant: T; change: (change: (entry: T) => T, label: string) => void; encounter: GmEncounter; edit: EncounterEdit
  enemy?: GmEnemy; actions: readonly GmTacticalAction[]
}) {
  const t = useT()
  const language = useLanguage()
  const effects = participant.effects ?? []
  const timingNames: Record<GmEffectTiming, string> = {
    round: t('Rodada', 'Round'), 'turn-start': t('Início do turno', 'Start of turn'), 'turn-end': t('Fim do turno', 'End of turn'),
    scene: t('Cena', 'Scene'), shift: t('Jornada', 'Shift'), minute: t('Minuto', 'Minute'), hour: t('Hora', 'Hour'),
    day: t('Dia', 'Day'), manual: t('Quando o mestre indicar', 'When the GM indicates'),
  }
  const formId = useId()
  const [adding, setAdding] = useState(false)
  const [condition, setCondition] = useState('')
  const [duration, setDuration] = useState('manual')
  const notices = participant.conditions.filter((id) => id === 'burning' || id === 'suffocating')
  const label = t('Efeitos temporários', 'Temporary effects')
  const linked = participant.conditions.find((id) => id === condition)
  const finish = (item: GmTimedEffect, face?: number, expire?: boolean) => change((current) => gmFinishEffect(current, item, face, expire), label)
  return <>
    {enemy && enemy.kind !== 'npc' && <>
      <GmTacticalMorale encounter={encounter} enemy={enemy} edit={edit} />
      <GmTacticalRecharge enemy={enemy} actions={actions} edit={edit} />
    </>}
    <GmInspectorSection title={label} meta={effects.length || (notices.length ? t('Efeito no turno', 'Turn effect') : undefined)}>
      {notices.map((id) => <p className="gm-tactical-note" key={id}>
        <strong>{statusRules[id][language].name}</strong>{' · '}<MechanicalText text={statusRules[id][language].text} />
      </p>)}
      {effects.map((item) => {
        const name = item.name || (item.condition && statusRules[item.condition][language].name)
        const remaining = item.remaining
        return <article key={item.id} className="gm-inspector-effect" aria-label={name}>
          <div className="gm-inspector-effect-heading">
            <div><h4>{name}</h4><small>{timingNames[item.timing]}</small></div>
            {item.die !== undefined ? <span>Cd{item.die}</span> : remaining !== undefined &&
              <span>{remaining} {remaining === 1 ? t('intervalo', 'interval') : t('intervalos', 'intervals')}</span>}
          </div>
          {item.lastRoll !== undefined && <small>{t('Última face', 'Last face')} · {item.lastRoll}</small>}
          {item.die ? <CountdownRoll die={item.die} apply={(face) => finish(item, face)} end={() => finish(item, undefined, true)} />
            : <div className="gm-inspector-buttons">
            {remaining !== undefined && <button className="gm-button" type="button" onClick={() => finish(item)}>
              {t('Confirmar um intervalo', 'Confirm one interval')}</button>}
            <button type="button" className="gm-button" onClick={() => finish(item, undefined, true)}>
              {t('Encerrar efeito', 'End effect')}</button>
          </div>}
        </article>
      })}
      <button type="button" className="gm-button" disabled={effects.length >= gmLimits.counters} onClick={() => {
        setCondition('')
        setDuration('manual')
        setAdding(true)
      }}><Plus size={15} aria-hidden="true" />{t('Registrar efeito', 'Track an effect')}</button>
    </GmInspectorSection>
    {adding && <PlayDialog title={t('Registrar efeito', 'Track an effect')} open onClose={() => setAdding(false)}
      className="gm-refined-dialog" footer={<button className="button" type="submit" form={formId}>
        {t('Confirmar efeito', 'Confirm effect')}</button>}>
      <form className="gm-form" id={formId} onSubmit={(event) => {
        event.preventDefault()
        const data = new FormData(event.currentTarget)
        const name = String(data.get('name') ?? '').trim()
        if (!name && !linked) {
          const field = event.currentTarget.elements.namedItem('name') as HTMLInputElement
          field.value = ''
          field.reportValidity()
          return
        }
        const die = gmCountdownFace(String(data.get('die') ?? ''))
        const remaining = duration === 'intervals' ? Number(data.get('remaining')) : undefined
        const timing = gmEffectTimings.find((timing) => timing === data.get('timing')) ?? 'manual'
        change((current) => {
          const prior = current.effects ?? []
          const condition = current.conditions.find((id) => id === linked)
          if (prior.length >= gmLimits.counters || !name && !condition) return current
          return { ...current, effects: [...prior, {
            id: nextGmId(prior), name, condition, die, remaining, timing, endsCondition: !!condition && data.has('endsCondition'),
          }] }
        }, label)
        setAdding(false)
      }}>
        <label className="field">{t('Nome do efeito', 'Effect name')}<input name="name" required={!linked} maxLength={gmLimits.name} /></label>
        <div className="gm-fields">
          <ChoiceField className="field" label={t('Quando conferir', 'When to check')}><Selection name="timing">
            {gmEffectTimings.map((timing) => <ChoiceOption key={timing} value={timing}>{timingNames[timing]}</ChoiceOption>)}
          </Selection></ChoiceField>
          <ChoiceField className="field" label={t('Como termina', 'How it ends')}><Selection value={duration} onChange={(selectedValue) => setDuration(selectedValue)}>
            <ChoiceOption value="manual">{t('Encerramento manual', 'End manually')}</ChoiceOption>
            <ChoiceOption value="intervals">{t('Após um número de intervalos', 'After a set number of intervals')}</ChoiceOption>
            <ChoiceOption value="die">{t('Dado regressivo', 'Countdown Die')}</ChoiceOption>
          </Selection></ChoiceField>
        </div>
        {duration === 'intervals' && <label className="field">{t('Intervalos restantes', 'Intervals remaining')}
          <input name="remaining" type="number" min="1" max={gmLimits.number} defaultValue="1" required /></label>}
        {duration === 'die' && <ChoiceField className="field" label={t('Dado regressivo', 'Countdown Die')}><Selection name="die" defaultValue="6">
          {gmCountdownFaces.map((die) => <ChoiceOption key={die} value={die}>Cd{die}</ChoiceOption>)}
        </Selection></ChoiceField>}
        {participant.conditions.length > 0 && <>
          <ChoiceField className="field" label={t('Estado associado', 'Associated condition')}>
            <Selection value={condition} onChange={(selectedValue) => setCondition(selectedValue)}>
              <ChoiceOption value="">{t('Nenhum', 'None')}</ChoiceOption>
              {participant.conditions.map((id) => <ChoiceOption key={id} value={id}>{statusRules[id][language].name}</ChoiceOption>)}
            </Selection>
          </ChoiceField>
          {linked && <label><input name="endsCondition" type="checkbox" /> {t('Encerrar também o estado associado', 'End the associated condition as well')}</label>}
        </>}
      </form>
    </PlayDialog>}
  </>
}
