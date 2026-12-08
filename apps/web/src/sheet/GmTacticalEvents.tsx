import { useState } from 'react'
import { gmActionConsequences } from '@vagabond/domain/gm-resolution'
import type { GmTacticalAction } from '@vagabond/domain/gm-action-range'
import { gmCountdownFace, gmFinishEffect, gmMoraleStatus, gmRecordMorale, gmStepCountdown } from '@vagabond/domain/gm-tactical-events'
import { gmCountdownFaces, gmEffectTimings, gmLimits, nextGmId, patchGmEnemy } from '@vagabond/domain/gm-table'
import type { EncounterEdit, GmCondition, GmCountdownFace, GmEffectTiming, GmEncounter, GmEnemy, GmHero, GmTimedEffect } from '@vagabond/domain/gm-table'
import { statusRules } from '@vagabond/rulebook/status'
import { gmRules, gmRuleTables } from '@vagabond/rulebook/gm-rules'
import { MechanicalText } from './MechanicalText'
import { openQuickDice } from './QuickDiceRoller'
import { useLanguage, useT } from './language'

function CountdownRoll({ die, apply }: { die: GmCountdownFace; apply: (face: number) => void }) {
  const t = useT()
  return <form className="gm-tactical-roll" onSubmit={(event) => {
    event.preventDefault()
    const form = event.currentTarget
    const face = Number(new FormData(form).get('face'))
    if (!Number.isInteger(face) || face < 1 || face > die) return
    apply(face)
    form.reset()
  }}>
    <button className="text-button" type="button" onClick={() => openQuickDice([{ sides: die, count: 1 }])}>{t('Abrir dado', 'Open die')} · d{die}</button>
    <label className="field">{t('Face registrada', 'Recorded face')}<input type="number" name="face" min="1" max={die} required /></label>
    <button className="gm-button" type="submit">{t('Confirmar dado regressivo', 'Confirm countdown die')}</button>
  </form>
}

function GmTacticalMorale({ encounter, enemy, edit }: { encounter: GmEncounter; enemy: GmEnemy; edit: EncounterEdit }) {
  const t = useT()
  const [damageFree, setDamageFree] = useState(false)
  const { group, prior, target, triggers, guaranteed } = gmMoraleStatus(encounter, enemy, damageFree)
  const resolved = (prior?.passes ?? 0) >= 3
  const reason = {
    'first-fall': t('Primeira morte do grupo', 'First death in the group'),
    'half-hp': t('Metade dos PV ou menos', 'At half HP or less'),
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
  return <details>
    <summary>{t('Moral', 'Morale')}{triggers.length && !resolved && target !== undefined ? ` · ${triggers.length}` : ''}</summary>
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
            <button type="button" className="text-button" onClick={() => openQuickDice([{ sides: 6, count: 2 }])}>{t('Abrir dados de Moral', 'Open Morale dice')}</button>
            <label className="field">{t('Total de Moral em 2d6', 'Morale total on 2d6')}<input name="total" type="number" min="2" max="12" required /></label>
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
  </details>
}

function GmTacticalRetreat() {
  const t = useT()
  const lang = useLanguage() === 'en' ? 1 : 0
  const [total, setTotal] = useState<number>()
  const guidance = gmRules.find(({ id }) => id === 'encontro-reacao')
  const rule = guidance?.paragraphs.find((text) => text[1].startsWith('An accepted surrender'))
  const reaction = total === undefined ? undefined : gmRuleTables.find(({ id }) => id === 'reacao')?.rows
    .find(({ first, last }) => Math.max(2, total) >= first && total <= last)
  return <details>
    <summary>{t('Retirada e rendição', 'Retreat and surrender')}</summary>
    <div className="gm-tactical-advice">
      <small>{rule?.[lang] ?? t('Um grupo que recua gasta a ação e o Movimento. Sem perseguição, o combate termina ao fim da rodada. Uma rendição aceita pode encerrar o combate.',
        'A retreating group spends its Action and Move. Without pursuit, combat ends after the round. An accepted surrender can end the fight.')}</small>
      <form className="gm-tactical-roll" onSubmit={(event) => {
        event.preventDefault()
        const data = new FormData(event.currentTarget)
        const result = Number(data.get('roll'))
        if (result >= 2 && result <= 12) setTotal(result + (data.has('influence') ? Number(data.get('presence')) : 0))
      }}>
        <button type="button" className="text-button" onClick={() => openQuickDice([{ sides: 6, count: 2 }])}>{t('Abrir dados de reação', 'Open reaction dice')}</button>
        <label className="field">{t('Reação em 2d6', 'Reaction on 2d6')}<input type="number" name="roll" min="2" max="12" required /></label>
        <label><input type="checkbox" name="influence" /> {t('Jogador informou sucesso em Influência', 'Player reported a successful Influence Check')}</label>
        <label className="field">{t('Carisma informado', 'Reported Presence')}<input type="number" name="presence" min="0" max={gmLimits.number} /></label>
        <button type="submit" className="gm-button">{t('Consultar reação', 'Check reaction')}</button>
        {reaction && <output aria-live="polite">{total} · {reaction.result[lang]}</output>}
      </form>
    </div>
  </details>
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
  return <details>
    <summary>{t('Recargas', 'Recharges')}{entries.length ? ` · ${entries.length}` : ''}</summary>
    <div className="gm-tactical-advice">
      {options.map((action) => {
        const entry = entries.find(({ action: id }) => id === action.id)
        const die = gmActionConsequences(action).recharge ?? null
        return <article className="gm-tactical-opposition-row" key={action.id} aria-label={action.names[lang]}>
          <strong>{action.names[lang]} · {entry?.die ? 'Cd' + entry.die : action.recharge}</strong>
          {entry && <small>{t('Ação em recarga', 'Action recharging')}{entry.lastRoll ? ` · ${t('Última face', 'Last face')} ${entry.lastRoll}` : ''}</small>}
          {entry?.die && <CountdownRoll die={entry.die} apply={(face) => finish(entry, face)} />}
          {entry ? <button className="text-button" type="button" onClick={() => finish(entry)}>{t('Liberar ação', 'Make action available')}</button>
            : <button className="gm-button" type="button" onClick={() => update((current) => current.recharges?.some((item) => item.action === action.id)
              ? current : { ...current, recharges: [...current.recharges ?? [], { action: action.id, die }] })}>
              {t('Registrar uso e recarga', 'Record use and recharge')}</button>}
        </article>
      })}
      {entries.filter(({ action }) => !options.some(({ id }) => id === action)).map((entry) => <button key={entry.action} className="text-button"
        type="button" onClick={() => finish(entry)}>{t('Encerrar recarga registrada', 'Clear recorded recharge')} · {entry.action}</button>)}
    </div>
  </details>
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
  const notices = participant.conditions.filter((id) => id === 'burning' || id === 'suffocating')
  const morale = enemy && enemy.kind !== 'npc' ? gmMoraleStatus(encounter, enemy, false) : undefined
  const moralePending = morale && morale.target !== undefined && (morale.prior?.passes ?? 0) < 3 && morale.triggers.length > 0
  const eventStatus = moralePending ? t('Teste de Moral pendente', 'Morale check pending')
    : enemy?.recharges?.length ? t('Recarga em andamento', 'Recharge in progress')
      : notices.length > 0 ? t('Efeito no turno', 'Turn effect') : undefined
  const label = t('Efeitos temporários', 'Temporary effects')
  const finish = (item: GmTimedEffect, face?: number, expire?: boolean) => change((current) => gmFinishEffect(current, item, face, expire), label)
  return <details className="gm-tactical-panel">
    <summary><span>{t('Moral, recargas e efeitos', 'Morale, recharges and effects')}</span>
      {eventStatus && <small className="gm-event-status">{eventStatus}</small>}
    </summary>
    <div>
      {enemy && enemy.kind !== 'npc' && <>
        <GmTacticalMorale encounter={encounter} enemy={enemy} edit={edit} />
        <GmTacticalRecharge enemy={enemy} actions={actions} edit={edit} />
        <GmTacticalRetreat />
      </>}
      {notices.length > 0 && <ul className="gm-tactical-targets">{notices.map((id) => <li key={id}>
        <strong>{statusRules[id][language].name}</strong> · <MechanicalText text={statusRules[id][language].text} />
      </li>)}</ul>}
      <details>
        <summary>{label}{effects.length ? ` · ${effects.length}` : ''}</summary>
        {effects.map((item) => <article key={item.id} className="gm-tactical-opposition-row" aria-label={item.name || statusRules[item.condition!][language].name}>
          <strong>{item.name || statusRules[item.condition!][language].name} · {timingNames[item.timing]}</strong>
          <small>{item.die !== undefined ? `Cd${item.die}` : item.remaining ?? timingNames.manual}
            {item.lastRoll ? ` · ${t('Última face', 'Last face')} ${item.lastRoll}` : ''}</small>
          {item.die ? <CountdownRoll die={item.die} apply={(face) => finish(item, face)} />
            : item.remaining !== undefined && <button className="gm-button" type="button" onClick={() => finish(item)}>
              {t('Confirmar um intervalo', 'Confirm one interval')}</button>}
          <button type="button" className="text-button" onClick={() => finish(item, undefined, true)}>{t('Encerrar efeito', 'End effect')}</button>
        </article>)}
        <details>
          <summary>{t('Registrar efeito', 'Track an effect')}</summary>
          <form className="gm-tactical-roll" onSubmit={(event) => {
            event.preventDefault()
            const form = event.currentTarget
            const data = new FormData(form)
            const name = String(data.get('name') ?? '').trim()
            const condition = participant.conditions.find((id) => id === data.get('condition'))
            const die = gmCountdownFace(String(data.get('die') ?? ''))
            const remaining = die ? undefined : Number(data.get('remaining')) || undefined
            const timing = gmEffectTimings.find((timing) => timing === data.get('timing')) ?? 'manual'
            if (!name && !condition) return
            change((current) => {
              const prior = current.effects ?? []
              return prior.length >= gmLimits.counters ? current : { ...current, effects: [...prior, {
                id: nextGmId(prior), name, condition, die, remaining, timing, endsCondition: !!condition && data.has('endsCondition'),
              }] }
            }, label)
            form.reset()
          }}>
            <label className="field">{t('Nome do efeito', 'Effect name')}<input name="name" maxLength={gmLimits.name} /></label>
            {participant.conditions.length > 0 && <>
              <label className="field">{t('Estado associado', 'Associated condition')}<select name="condition">
                <option value="">{t('Nenhum', 'None')}</option>
                {participant.conditions.map((id: GmCondition) => <option key={id} value={id}>{statusRules[id][language].name}</option>)}
              </select></label>
              <label><input name="endsCondition" type="checkbox" /> {t('Encerrar também o estado associado', 'End the associated condition as well')}</label>
            </>}
            <label className="field">{t('Quando conferir', 'When to check')}<select name="timing">
              {gmEffectTimings.map((timing) => <option key={timing} value={timing}>{timingNames[timing]}</option>)}
            </select></label>
            <label className="field">{t('Dado regressivo', 'Countdown die')}<select name="die">
              <option value="">{t('Nenhum', 'None')}</option>
              {gmCountdownFaces.map((die) => <option key={die} value={die}>Cd{die}</option>)}
            </select></label>
            <label className="field">{t('Intervalos para efeito sem dado', 'Intervals for effects without a die')}
              <input name="remaining" type="number" min="1" max={gmLimits.number} /></label>
            <button type="submit" className="gm-button">{t('Confirmar efeito', 'Confirm effect')}</button>
          </form>
        </details>
      </details>
    </div>
  </details>
}
