import { useState } from 'react'
import type { GmEncounter, GmToken } from '@vagabond/domain/gm-table'
import { useT } from '../sheet/language'
import { beastAreaAction, beastAreaEnemyDamage, beastAreaHeroDamage, beastAreaSkill, beastAreaTargets } from './beast-area'
import type { BeastAreaCheck, BeastAreaCritical, BeastAreaDraft } from './beast-area'
import type { CombatMovement } from './combat-movement'
import type { HeroLink } from './PlayArea'
import { attackSkillName } from './hero-attack'
import { WardReactionControls, WardReactionResult } from './WardReactionControls'
import type { WardHit } from './ward-reaction'
import type { WardOptionsForHit } from './ward-hit'
import type { Command } from './engine'

const targetName = (board: GmEncounter, heroes: readonly (HeroLink | undefined)[], token: GmToken) =>
  (token.heroId === undefined ? board.enemies.find(enemy => enemy.id === token.enemyId)?.name : heroes[token.heroId - 1]?.name) ?? token.name

export function toggleBeastAreaTarget(draft: BeastAreaDraft, token: number): BeastAreaDraft {
  const chosen = draft.chosen.includes(token) ? draft.chosen.filter(id => id !== token) : [...draft.chosen, token]
  return { ...draft, chosen }
}

export function BeastAreaSetup({ board, heroes, movement, draft, change, aim, submit, close, saving }: {
  board: GmEncounter; heroes: readonly (HeroLink | undefined)[]; movement?: CombatMovement; draft: BeastAreaDraft;
  change: (draft: BeastAreaDraft) => void; aim: () => void; submit: () => void; close: () => void; saving: boolean
}) {
  const t = useT()
  const action = beastAreaAction(board, draft)
  if (!action) return null
  const eligible = beastAreaTargets(board, draft, movement, heroes)
  const targets = draft.kind === 'gas' ? eligible : eligible.filter(token => draft.chosen.includes(token.id))
  const hero = heroes[draft.actor - 1]
  const usesCheck = targets.some(token => token.enemyId !== undefined)
  const skill = usesCheck && beastAreaSkill(board, draft, hero)
  return <section className="solo-card solo-hero-attack" aria-label={t('Preparar ação da fera', 'Prepare beast action')}>
    <h3>{t(...action.names)}</h3>
    <p>{action.count}d{action.sides} · {t('Recarga', 'Recharge')} Cd{action.recharge}</p>
    {draft.kind === 'gas' && <button className="button" type="button" onClick={aim}>
      {t('Indicar direção no mapa', 'Aim on the map')}</button>}
    {draft.kind === 'gas' && eligible.length > 0 && <p>{eligible.map(token => targetName(board, heroes, token)).join(', ')}</p>}
    {draft.kind === 'frost' && <fieldset className="solo-spell-targets">
      <legend>{t('Alvos dentro da aura', 'Targets within the aura')}</legend>
      {eligible.map(token => <label key={token.id} className="solo-check-label">
        <input type="checkbox" checked={draft.chosen.includes(token.id)} onChange={() => change(toggleBeastAreaTarget(draft, token.id))} />
        {targetName(board, heroes, token)}
      </label>)}
      {!eligible.length && <span>{t('Nenhum alvo no alcance.', 'No target in range.')}</span>}
    </fieldset>}
    {skill && <p>{t(...skill.name)} · {skill.difficulty}</p>}
    {usesCheck && !!hero?.luck && <label className="solo-check-label"><input type="checkbox" checked={!!draft.spendLuck}
      onChange={event => change({ ...draft, spendLuck: event.currentTarget.checked ? true : undefined })} />
      {t('Gastar 1 Sorte para obter Vantagem', 'Spend 1 Luck for Favor')}</label>}
    <div className="solo-actions">
      <button className="button solo-primary" type="button" onClick={submit} disabled={saving || !targets.length || usesCheck && !skill}>
        {t('Rolar ação da fera', 'Roll beast action')}</button>
      <button className="text-button solo-cancel" type="button" onClick={close}>{t('Voltar ao tabuleiro', 'Back to board')}</button>
    </div>
  </section>
}

export function BeastAreaResolution({ board, heroes, attempt, protectedEnemies, wardOptions, send, saving, finish }: {
  board: GmEncounter; heroes: readonly (HeroLink | undefined)[]; attempt: BeastAreaCheck; protectedEnemies: ReadonlySet<number>;
  wardOptions: WardOptionsForHit; send: (action: Extract<Command, { type: 'wardReact' | 'beastSaveCritical' }>) => Promise<boolean | void>;
  saving: boolean; finish: (critical?: BeastAreaCritical) => void
}) {
  const t = useT()
  const action = beastAreaAction(board, attempt.draft)
  const [picked, setPicked] = useState<BeastAreaCritical>('damage')
  if (!action) return null
  const critical = attempt.check?.d20 === 20 ? attempt.wardCritical ?? picked : undefined
  const tokens = board.tokens.filter(token => attempt.creatures.includes(token.id) || attempt.saves.some(save => save.token === token.id))
  const check = attempt.check
  const pendingCritical = attempt.chooseSaveCritical && attempt.saves.some(save => save.d20 === 20 && !save.benefit)
  return <section className="solo-card solo-hero-attack" aria-label={t('Resolver ação da fera', 'Resolve beast action')}>
    <h3>{t(...action.names)}</h3>
    {check && <p>{t(...attackSkillName(check.skill))} · {diceText(check)}</p>}
    <p>{t('Dano compartilhado', 'Shared damage roll')} · {attempt.dice.join(' + ')}
      {attempt.savagery > 0 && ' + ' + attempt.savagery}
      {attempt.weak !== undefined && ' · ' + t('Fraqueza', 'Weak') + ' +' + attempt.weak}</p>
    {critical && <label className="field">{t('Benefício do crítico', 'Critical benefit')}
      <select value={critical} disabled={saving || !!attempt.wards?.length} onChange={event => setPicked(event.currentTarget.value === 'luck' ? 'luck' : 'damage')}>
        <option value="damage">{t('Somar o atributo ao dano', 'Add the attribute to damage')}</option>
        <option value="luck">{t('Ganhar 1 Sorte', 'Gain 1 Luck')}</option>
      </select>
    </label>}
    <ul className="solo-spell-targets">
      {tokens.map(token => {
        const enemy = board.enemies.find(candidate => candidate.id === token.enemyId)
        const save = attempt.saves.find(entry => entry.token === token.id)
        const damage = enemy ? beastAreaEnemyDamage(attempt, enemy, (enemy.armor ?? 0) + Number(protectedEnemies.has(enemy.id)), critical, token.id)
          : beastAreaHeroDamage(attempt, save, critical).damage
        const name = targetName(board, heroes, token)
        const reaction = attempt.wards?.find(ward => ward.target === token.id)?.reaction
        const hit: WardHit = { type: 'beast', key: attempt.key, target: token.id, critical }
        const options = wardOptions(hit)
        const choose = save?.d20 === 20 && attempt.chooseSaveCritical
        return <li key={token.id}>
          {name} · {save && t('Fortitude', 'Endure') + ' ' + diceText(save) + ' · '}
          {choose && !save.benefit ? t('Crítico', 'Critical') : `${damage} ${t('de dano', 'damage')}`}
          {choose && <label className="field">{t('Crítico de Fortitude · ', 'Endure critical · ') + name}
            <select value={save.benefit ?? ''} disabled={saving || !!reaction} onChange={event => {
              const benefit = event.currentTarget.value === 'luck' ? 'luck' : 'action'
              void send({ type: 'beastSaveCritical', key: attempt.key, target: token.id, benefit })
            }}>
              <option value="" disabled>{t('Escolha o benefício', 'Choose benefit')}</option>
              <option value="action">{t('Anular dano e usar uma ação', 'Avoid damage and take an Action')}</option>
              <option value="luck">{t('Ganhar 1 Sorte', 'Gain 1 Luck')}</option>
            </select>
          </label>}
          {reaction ? <WardReactionResult reaction={reaction} caster={heroes[reaction.actor - 1]?.name} />
            : options.length > 0 && <WardReactionControls options={options} hit={hit} target={name} saving={saving} send={send} />}
        </li>
      })}
    </ul>
    <button className="button solo-primary" type="button" disabled={saving || pendingCritical} onClick={() => finish(critical)}>
      {t('Confirmar ação da fera', 'Confirm beast action')}</button>
  </section>
}

function diceText(test: { d20: number; difficulty: number; bonus?: number; penalty?: number }) {
  return 'd20 ' + test.d20 + (test.bonus ? ' + ' + test.bonus : test.penalty ? ' − ' + test.penalty : '') + ' / ' + test.difficulty
}
