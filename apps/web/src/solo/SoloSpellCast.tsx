import { useState } from 'react'
import { Dices, Sparkles } from 'lucide-react'
import type { GmEncounter } from '@vagabond/domain/gm-table'
import { linkedToken } from '@vagabond/domain/gm-table'
import { castingOptions } from '@vagabond/domain/spell-calculator'
import { deliveries } from '@vagabond/rulebook/magic'
import { englishDeliveries } from '@vagabond/rulebook/magic-en'
import { formatDistance } from '@vagabond/domain/distance'
import { displayName, useLanguage, useT } from '../sheet/language'
import { SpellText } from '../sheet/SpellText'
import { attackSkillName } from './hero-attack'
import type { HeroLink } from './PlayArea'
import type { Command } from './engine'
import { canFocusCast, castAppliesEffect, castCritical, castEligible, castEnemyHarm, castHarm, castHits, castLuckSpent, castNeedsCheck, castNeedsPoint, castRequiresReview,
  castSkills, castTargetLimit, castTargetName, castTargetRelation, castTotal, castUsesChoice, immediateDeliveries, newCastDraft, quotedCast, rollCastDamage, rollCastReroll,
  selectedCastTargets, tacticalSpells } from './spell-cast'
import type { CastBenefit, CastDraft, TacticalCast } from './spell-cast'

export function toggleCastTarget(draft: CastDraft, id: number): CastDraft {
  const targets = draft.targets.includes(id) ? draft.targets.filter(token => token !== id)
    : castTargetLimit(draft) === 1 ? [id] : draft.targets.length < castTargetLimit(draft) ? [...draft.targets, id] : draft.targets
  return { ...draft, targets }
}

type Props = {
  board: GmEncounter; heroes: readonly (HeroLink | undefined)[]; draft: CastDraft; change: (draft: CastDraft) => void
  choosePoint: () => void; choosingPoint: boolean; submit: (draft: CastDraft) => Promise<boolean>; close: () => void
}

export function CastSetup({ board, heroes, draft, change, choosePoint, choosingPoint, submit, close }: Props) {
  const t = useT()
  const language = useLanguage()
  const english = language === 'en'
  const [busy, setBusy] = useState(false)
  const [advanced, setAdvanced] = useState(false)
  const hero = heroes[draft.actor - 1]
  const casting = hero?.casting
  const spell = tacticalSpells.get(draft.spellId)
  if (!casting || !hero || !spell) return null
  const { sheet, resources } = casting
  const available = sheet.heroClass?.id === 'wizard' && sheet.level >= 10 ? [...tacticalSpells.values()] : sheet.spells.map(({ entry }) => entry)
  const options = castingOptions(sheet, draft.spellId, draft.delivery, draft.mode)
  const skills = castSkills(sheet, draft.spellId)
  const skill = skills.find(skill => skill.id === draft.skill) ?? skills[0]
  const eligible = castEligible(board, draft)
  const selected = selectedCastTargets(board, draft)
  const test = castNeedsCheck(board, draft, selected)
  const marker = linkedToken(board, { id: draft.actor, type: 'hero' })
  const hex = board.grid?.mode === 'hex'
  const quote = quotedCast(sheet, draft, resources)
  const hint = !marker ? t('Posicione o conjurador no tabuleiro.', 'Place the caster on the map.')
    : quote?.prohibitingConditions.length ? t('Um estado impede a conjuração.', 'A condition prevents casting.')
    : quote?.handsReady === false ? t('Libere as duas mãos ou empunhe um Foco na ficha.', 'Free both hands or equip a Trinket on the sheet.')
    : castNeedsPoint(draft.delivery) && (!draft.point || ((draft.delivery === 'line' || draft.delivery === 'cone') && draft.point.x === marker.x && draft.point.y === marker.y))
      ? t('Escolha o ponto ou a direção no mapa.', 'Choose the position or direction on the map.')
    : castUsesChoice(draft.delivery) && !selected.length ? t('Escolha um alvo destacado no mapa ou na lista.', 'Choose a highlighted target on the map or in the list.')
    : draft.spellId === 'missile' && draft.mode !== 'damage' && selected.length > 1
      ? t('Para distribuir projéteis entre vários alvos, resolva a conjuração como ação livre.', 'To split bolts among multiple targets, resolve the casting as a free action.')
    : test && !skill ? t('A ficha precisa ter uma perícia de conjuração para este teste.', 'The sheet needs a casting skill for this check.')
    : quote?.cast.exceedsLimit ? t('A conjuração excede seu limite.', 'The cast exceeds your casting limit.')
    : quote?.cast.missingMana || quote?.cast.exceedsPool ? t('Mana insuficiente para a configuração.', 'Insufficient Mana for this configuration.')
    : quote?.cast.missingHp ? t('PV insuficientes para o custo escolhido.', 'Insufficient HP for the chosen cost.')
    : !quote ? t('Confira a combinação de custos.', 'Check the combination of costs.') : undefined
  const names = heroes.map(hero => hero?.name ?? '')
  const number = (key: 'steps' | 'width' | 'height' | 'damage' | 'effect' | 'push' | 'hpPayment', label: string) => <label className="field">{label}
    <input type="number" min={0} max={30} value={draft[key]} onChange={event => {
      const value = Number(event.currentTarget.value)
      const targets = key === 'steps' && draft.delivery === 'remote' ? draft.targets.slice(0, 1 + value) : draft.targets
      change({ ...draft, [key]: value, targets })
    }} />
  </label>
  return <section className="solo-hero-attack solo-spell-cast" aria-label={t('Preparar conjuração', 'Prepare cast')}>
    <h4>{t('Conjuração de ', 'Casting by ') + hero.name}</h4>
    <form onSubmit={async event => {
      event.preventDefault()
      if (hint || busy) return
      setBusy(true)
      try { if (await submit({ ...draft, skill: skill?.id, spendLuck: test && draft.spendLuck })) close() }
      finally { setBusy(false) }
    }}>
      <div className="solo-attack-fields">
        <label className="field">{t('Feitiço', 'Spell')}
          <select value={draft.spellId} onChange={event => change(newCastDraft(draft.actor, event.currentTarget.value))}>
            {available.map(entry => <option key={entry.id} value={entry.id}>{displayName(language, entry)}</option>)}
          </select>
        </label>
        <label className="field">{t('Forma de entrega', 'Delivery')}
          <select value={draft.delivery} onChange={event => {
            const delivery = event.currentTarget.value as CastDraft['delivery']
            change({ ...draft, delivery, steps: 0, width: 0, height: 0, point: undefined, targets: [], overrides: [] })
          }}>
            {immediateDeliveries.map(id => <option key={id} value={id} disabled={hex && id !== 'touch' && id !== 'remote'}>
              {(english ? englishDeliveries : deliveries).find(delivery => delivery.id === id)?.name}</option>)}
          </select>
        </label>
        {spell.damageBase && <label className="field">{t('Aplicar', 'Apply')}
          <select value={draft.mode} onChange={event => {
            const mode = event.currentTarget.value as CastDraft['mode']
            change({ ...draft, mode, damage: 0, effect: 0, push: 0, focus: mode !== 'damage' && draft.focus })
          }}>
            <option value="damage">{t('Dano', 'Damage')}</option>
            <option value="effect">{t('Efeito', 'Effect')}</option>
            <option value="both">{t('Dano e efeito', 'Damage and effect')}</option>
          </select>
        </label>}
        {test && skills.length > 0 && <label className="field">{t('Perícia de conjuração', 'Casting skill')}
          <select value={skill?.id} onChange={event => change({ ...draft, skill: event.currentTarget.value as CastDraft['skill'] })}>
            {skills.map(skill => <option key={skill.id} value={skill.id}>{t(...attackSkillName(skill.id))} · {skill.difficulty}</option>)}
          </select>
        </label>}
      </div>
      {castNeedsPoint(draft.delivery) && <div className="solo-actions">
        <button type="button" className="button" aria-pressed={choosingPoint} onClick={choosePoint}>
          {draft.delivery === 'line' || draft.delivery === 'cone' ? t('Indicar direção no mapa', 'Aim on the map') : t('Marcar área no mapa', 'Place area on the map')}
        </button>
        {draft.point && <span>{t('Coluna', 'Column')} {draft.point.x + 1} · {t('Linha', 'Row')} {draft.point.y + 1}</span>}
      </div>}
      {castUsesChoice(draft.delivery) && eligible.length > 0 && <fieldset className="solo-spell-targets">
        <legend>{t('Alvos', 'Targets')} · {selected.length}{draft.delivery !== 'aura' && '/' + castTargetLimit(draft)}</legend>
        {eligible.map(token => <label className="solo-check-label" key={token.id}>
          <input type="checkbox" checked={draft.targets.includes(token.id)} onChange={() => change(toggleCastTarget(draft, token.id))} />
          {castTargetName(board, token, names) || t('Objeto', 'Object')}
        </label>)}
      </fieldset>}
      {!castUsesChoice(draft.delivery) && selected.length > 0 && <p>{t('Na área', 'In the area')} · {selected.map(token => castTargetName(board, token, names) || t('Objeto', 'Object')).join(', ')}</p>}
      {canFocusCast(spell, draft.mode) && !resources.conditionIds?.includes('dazed') && <label className="solo-check-label">
        <input type="checkbox" checked={draft.focus} onChange={event => change({ ...draft, focus: event.currentTarget.checked })} />
        {t('Manter Concentração se a conjuração funcionar', 'Focus if the cast succeeds')}
      </label>}
      <details className="solo-guide-details" open={advanced} onToggle={event => setAdvanced(event.currentTarget.open)}>
        <summary>{t('Amplificação e circunstâncias', 'Upcasting and circumstances')}</summary>
        <div className="solo-attack-fields">
          {options.deliveryUpcast && number('steps', draft.delivery === 'remote' ? t('Alvos adicionais', 'Additional targets') : t('Ampliações da entrega', 'Delivery increments'))}
          {draft.delivery === 'line' && options.deliveryUpcast && number('width', t('Ampliações de largura', 'Width increments'))}
          {draft.delivery === 'line' && options.deliveryUpcast && number('height', t('Ampliações de altura', 'Height increments'))}
          {options.damage && !options.spell?.archwizard && number('damage', t('Dados de dano adicionais', 'Additional damage dice'))}
          {(options.effect === 'linear' || options.effect === 'push' || options.effect === 'enchant') && number('effect', t('Mana para amplificar o efeito', 'Mana to upcast the effect'))}
          {options.effect === 'push' && number('push', t('Ampliações de distância', 'Distance increments'))}
          {options.isSorcerer && number('hpPayment', t('PV usados como Mana', 'HP used as Mana'))}
          {test && <label className="field">{t('Circunstância', 'Circumstance')}
            <select value={draft.circumstance} onChange={event => change({ ...draft, circumstance: event.currentTarget.value as CastDraft['circumstance'] })}>
              <option value="normal">{t('Nenhuma', 'None')}</option><option value="favor">{t('Vantagem', 'Favor')}</option>
              <option value="hinder">{t('Desvantagem', 'Hinder')}</option>
            </select>
          </label>}
        </div>
        {options.elven && <label className="solo-check-label">
          <input type="checkbox" checked={draft.discount} onChange={event => change({ ...draft, discount: event.currentTarget.checked })} />
          {t('Aplicar desconto élfico', 'Apply elven discount')}
        </label>}
        <label className="solo-check-label">
          <input type="checkbox" checked={draft.complex} onChange={event => change({ ...draft, complex: event.currentTarget.checked })} />
          {t('Há um alvo involuntário ou objeto complexo adicional', 'An additional target is unwilling or a complex object')}
        </label>
        {test && !!hero.luck && <label className="solo-check-label">
          <input type="checkbox" checked={draft.spendLuck} onChange={event => change({ ...draft, spendLuck: event.currentTarget.checked })} />
          {t('Gastar 1 Sorte para obter Vantagem', 'Spend 1 Luck for Favor')}
        </label>}
        {(quote?.damageDice || spell.id === 'burn') && selected.map(token => <label className="field" key={token.id}>
          {castTargetName(board, token, names) || t('Objeto', 'Object')} · {t('Dano', 'Damage')}
          <select value={draft.overrides.find(entry => entry.token === token.id)?.relation ?? castTargetRelation(board, token, spell.damageBase)}
            onChange={event => change({ ...draft, overrides: [...draft.overrides.filter(entry => entry.token !== token.id),
              { token: token.id, relation: event.currentTarget.value as CastDraft['overrides'][number]['relation'] }] })}>
            <option value="ordinary">{t('Aplicar Armadura', 'Apply Armor')}</option>
            <option value="weak">{t('Fraqueza', 'Weak')}</option>
            <option value="immune">{t('Imunidade', 'Immune')}</option>
            <option value="guided">{t('Resolver pelo perfil', 'Resolve from profile')}</option>
          </select>
        </label>)}
      </details>
      <details className="solo-guide-details">
        <summary>{displayName(language, spell)}</summary>
        <SpellText entry={spell} />
      </details>
      {quote && <p className="solo-consequence">
        <strong>{quote.cast.mana} Mana</strong>{quote.cast.hp > 0 && ' + ' + quote.cast.hp + t(' PV', ' HP')}
        {' · '}{t('Disponível', 'Available')} {quote.currentMana}/{quote.maximumMana}
        {quote.damageDice && ' · ' + quote.damageDice.count + 'd' + quote.damageDice.sides}
        {quote.size !== undefined && draft.delivery !== 'remote' && ' · ' + (draft.delivery === 'cube'
          ? quote.size + t(' cubo(s)', ' cube(s)') : formatDistance(quote.size, english))}
      </p>}
      {hint && <p role="status">{hint}</p>}
      <div className="solo-actions">
        <button type="submit" className="button solo-primary" disabled={!!hint || busy || hero.hp === 0}>
          {test ? <Dices size={16} aria-hidden="true" /> : <Sparkles size={16} aria-hidden="true" />}
          {test ? t('Rolar conjuração · d20', 'Roll cast check · d20') : t('Preparar efeito', 'Prepare effect')}</button>
        <button type="button" className="text-button" onClick={close}>{t('Voltar ao tabuleiro', 'Back to tactical board')}</button>
      </div>
    </form>
  </section>
}

export function CastResolution({ board, cast, heroes, send, finish }: {
  board: GmEncounter; cast: TacticalCast; heroes: readonly (HeroLink | undefined)[]
  send: (command: Command) => Promise<boolean>; finish: (key: string) => Promise<boolean>
}) {
  const t = useT()
  const language = useLanguage()
  const [busy, setBusy] = useState(false)
  const spell = tacticalSpells.get(cast.plan.spellId)!
  const { plan, rolled } = cast
  const hit = castHits(cast)
  const critical = castCritical(cast)
  const pendingDice = !rolled && castRequiresReview(cast)
  const effect = castAppliesEffect(cast)
  const names = heroes.map(hero => hero?.name ?? '')
  const action = async (call: () => Promise<boolean>) => {
    if (busy) return
    setBusy(true)
    try { await call() } finally { setBusy(false) }
  }
  const roll = (benefit?: CastBenefit) => void action(() => send({ type: 'spellDamage', key: cast.key, damage: rollCastDamage(cast, benefit) }))
  return <section className="solo-hero-attack solo-spell-cast" aria-label={t('Resolver conjuração', 'Resolve cast')}>
    <h4>{displayName(language, spell)} · {plan.caster}</h4>
    <p className="solo-defense-result" role="status">
      {plan.difficulty === undefined ? t('Sem teste', 'No check')
        : `d20 ${cast.d20.join(' → ')}${cast.bonus ? (plan.modifier > 0 ? ' + ' : ' − ') + cast.bonus : ''} = ${castTotal(cast)} / ${plan.difficulty}`}
      {' · '}{critical ? t('Crítico', 'Critical') : hit ? t('Êxito', 'Success') : t('Falha', 'Failure')}
    </p>
    {pendingDice && (critical ? <div className="solo-actions">
      {plan.dice && <button className="button solo-primary" disabled={busy} type="button" onClick={() => roll('damage')}>{t('Somar atributo ao dano', 'Add stat to damage')}</button>}
      {spell.critical && <button className="button" disabled={busy} type="button" onClick={() => roll('spell')}>{t('Aplicar crítico do feitiço', 'Use the spell critical')}</button>}
      <button className="button" disabled={busy} type="button" onClick={() => roll('luck')}>{t('Ganhar 1 Sorte', 'Gain 1 Luck')}</button>
    </div> : <button className="button solo-primary" disabled={busy} type="button" onClick={() => roll()}><Dices size={16} aria-hidden="true" />
      {t('Rolar dano', 'Roll damage')} · {plan.dice?.count}d{plan.dice?.sides}</button>)}
    {!rolled && !hit && castLuckSpent(cast) < plan.luck && cast.d20.length < 20 && <button type="button" className="button" disabled={busy}
      onClick={() => void action(() => send({ type: 'spellReroll', key: cast.key, face: rollCastReroll() }))}>
      {t('Gastar 1 Sorte e rerrolar d20', 'Spend 1 Luck and reroll d20')}</button>}
    {rolled?.dice.length ? <div>
      <p>{t('Dano compartilhado', 'Shared damage roll')} · {rolled.dice.map(chain => chain.join('+')).join(' / ')}
        {rolled.benefit === 'damage' && ' + ' + plan.attribute}{rolled.weak && ' · ' + t('Fraqueza', 'Weak') + ' +' + rolled.weak.join('+')}</p>
      <ul className="solo-spell-targets">
        {plan.targets.map(target => {
          const token = board.tokens.find(token => token.id === target.token)
          if (!token) return null
          const enemy = board.enemies.find(enemy => enemy.id === token.enemyId)
          const armor = token.heroId !== undefined ? heroes[token.heroId - 1]?.armor ?? 0 : enemy?.armor ?? 0
          const damage = enemy ? castEnemyHarm(enemy, cast, target) : castHarm(cast, target, armor)
          return <li key={target.token}>{castTargetName(board, token, names) || t('Objeto', 'Object')} · {target.relation === 'guided'
            ? t('Aplique o dano pelo perfil após confirmar.', 'Apply damage from the profile after confirming.')
            : target.relation === 'immune' ? t('Imune', 'Immune') : damage + t(' de dano', ' damage')}</li>
        })}
      </ul>
    </div> : null}
    {effect && <div className="solo-consequence">
      <strong>{t('Efeito do feitiço', 'Spell effect')}</strong>
      {spell.id === 'burn' && <p>{t('A Mesa aplica Em Chamas aos alvos elegíveis. Resolva o dano recorrente e o dado regressivo no próximo turno.',
        'The table applies Burning to eligible targets. Resolve ongoing damage and the countdown die next round.')}</p>}
      {spell.id === 'cure' && <p>{t('A Mesa encerra Cego e Enjoado. Acompanhe a imunidade temporária conforme a duração.',
        'The table ends Blinded and Sickened. Track the temporary immunity for the spell’s duration.')}</p>}
      <SpellText entry={spell} showDamage={false} />
      {plan.focus && <p>{t('A Mesa registra a Concentração na ficha. Contra alvos involuntários, gaste 1 Mana e teste no início do turno para mantê-la.',
        'The table records Focus on the sheet. Against unwilling targets, spend 1 Mana and make a check at the start of your turn to maintain it.')}</p>}
    </div>}
    <p>{t('Ao confirmar', 'On confirmation')} · {plan.price} Mana{plan.hpPayment > 0 && ' + ' + plan.hpPayment + t(' PV', ' HP')}
      {castLuckSpent(cast) > 0 && ' · −' + castLuckSpent(cast) + t(' Sorte', ' Luck')}</p>
    {!pendingDice && <button type="button" className="button solo-primary" disabled={busy} onClick={() => void action(() => finish(cast.key))}>
      {t('Confirmar conjuração', 'Confirm cast')}</button>}
  </section>
}
