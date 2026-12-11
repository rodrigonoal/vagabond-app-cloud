import { useContext, useState } from 'react'
import { mesmerQualifies } from './mesmer'
import { WardReactionControls, WardReactionResult } from './WardReactionControls'
import type { WardHit } from './ward-reaction'
import type { WardOptionsForHit } from './ward-hit'
import { MistCheckContext, VapourCheckContext } from './CheckDice'
import { Dices, Sparkles } from 'lucide-react'
import type { GmEncounter, GmToken } from '@vagabond/domain/gm-table'
import { linkedToken, tokenColors } from '@vagabond/domain/gm-table'
import { castingOptions } from '@vagabond/domain/spell-calculator'
import { deliveries } from '@vagabond/rulebook/magic'
import { englishDeliveries } from '@vagabond/rulebook/magic-en'
import { formatDistance } from '@vagabond/domain/distance'
import { colorNames } from '../sheet/GmParticipants'
import { displayName, useLanguage, useT } from '../sheet/language'
import { SpellText } from '../sheet/SpellText'
import { attackSkillName } from './hero-attack'
import type { HeroLink } from './PlayArea'
import type { Command } from './engine'
import { aquaAreaCells, aquaPushAllowed, aquaUsesArea, isAquaMode, canFocusCast, castAppliesEffect, castAttacksCharmer, castCritical, castEligible, castEnemyHarm, castHarm, castHits, fearSources, castLuckSpent, castNeedsCheck, castNeedsPoint, castPointVisible, castRequiresReview,
  castSelectsTargets, castSkills, castTargetLimit, castTargetName, castTargetRelation, castTotal, castUsesChoice, immediateDeliveries, newCastDraft, quotedCast, rollCastDamage, rollCastReroll,
  selectedCastTargets, tacticalSpells } from './spell-cast'
import type { CastBenefit, CastDraft, TacticalCast } from './spell-cast'
import { canUpcastFocus, focusBlocked, focusTargets, nextFocusReview } from './spell-focus'
import type { FocusSelection, FocusSpell } from './spell-focus'
import { glyphSiteAllowed } from './combat-glyph'
import type { CombatGlyph } from './combat-glyph'
import type { CombatMovement } from './combat-movement'
import { canControlTarget, isTempoDirection, sleepTargetTotal, spellTargetLevel } from './spell-effects'
import { polymorphBoard, polymorphForms, polymorphLimit } from './polymorph'
import { creatureVariants } from '@vagabond/rulebook/gm-creatures'
import { beastSize } from '../sheet/BeastReference'
import type { HeroSpellCondition, ObjectHold } from './spell-effects'
import { aquaPushSize } from './spell-push'

export function toggleCastTarget(draft: CastDraft, id: number): CastDraft {
  const targets = draft.targets.includes(id) ? draft.targets.filter(token => token !== id)
    : castTargetLimit(draft) === 1 ? [id] : draft.targets.length < castTargetLimit(draft) ? [...draft.targets, id] : draft.targets
  return { ...draft, targets }
}

export function FearSourceField({ choices, value, change }: {
  choices: readonly { id: number; name: string }[]; value?: number; change: (source?: number) => void
}) {
  const t = useT()
  return <label className="field">{t('Fonte do medo', 'Source of fear')}
    <select value={value ?? ''} onChange={event => change(event.currentTarget.value ? Number(event.currentTarget.value) : undefined)}>
      <option value="">{t('Escolha um alvo visível', 'Choose a visible target')}</option>
      {choices.map(({ id, name }) => <option value={id} key={id}>{name}</option>)}
    </select>
  </label>
}

type Props = {
  board: GmEncounter; heroes: readonly (HeroLink | undefined)[]; draft: CastDraft; change: (draft: CastDraft) => void
  choosePoint: () => void; choosingPoint: boolean; submit: (draft: CastDraft) => Promise<boolean>; close: () => void
  glyphs: CombatGlyph[]; movement?: CombatMovement; spellHeroConditions?: readonly HeroSpellCondition[]; objectHolds?: readonly ObjectHold[]
}

export function CastSetup({ board, heroes, draft: initial, change, choosePoint, choosingPoint, submit, close, glyphs, movement, spellHeroConditions, objectHolds }: Props) {
  const draft: CastDraft = initial.spellId === 'aqua' && !castUsesChoice(initial.delivery) && !initial.aqua
    ? { ...initial, aqua: 'fill' } : initial
  const t = useT()
  const language = useLanguage()
  const english = language === 'en'
  const [busy, setBusy] = useState(false)
  const [advanced, setAdvanced] = useState(false)
  const hero = heroes[draft.actor - 1]
  const mist = useContext(MistCheckContext)(hero?.id)
  const vapours = useContext(VapourCheckContext)(hero?.id)
  const casting = hero?.casting
  const spell = tacticalSpells.get(draft.spellId)
  if (!casting || !hero || !spell) return null
  const { sheet, resources } = casting
  const available = sheet.heroClass?.id === 'wizard' && sheet.level >= 10 ? [...tacticalSpells.values()] : sheet.spells.map(({ entry }) => entry)
  if (draft.delivery === 'glyph' && !draft.glyph) return <GlyphSetup board={board} movement={movement} heroes={heroes} draft={draft} change={change}
    choosePoint={choosePoint} choosingPoint={choosingPoint} submit={submit} close={close} glyphs={glyphs} />
  const options = castingOptions(sheet, draft.spellId, draft.delivery, draft.mode)
  const skills = castSkills(sheet, draft.spellId)
  const skill = skills.find(skill => skill.id === draft.skill) ?? skills[0]
  const eligible = castEligible(board, draft, movement)
  const selected = selectedCastTargets(board, draft, movement)
  const druid = sheet.heroClass?.id === 'druid'
  const forms = draft.form ? polymorphForms(sheet.level, druid) : []
  const chosenForm = forms.find(form => form.id === draft.form?.profileId)
  const variants = chosenForm ? creatureVariants(chosenForm) : []
  const formFits = !draft.form || !!polymorphBoard(board, { ...draft, formLimit: polymorphLimit(sheet.level, druid),
    targets: selected.map(token => ({ token: token.id, relation: 'ordinary' })) }, movement)
  const canKeepForm = druid && sheet.level >= 6 && selected.length === 1 && selected[0]?.heroId === draft.actor
  const fearChoices = spell.id === 'fear' ? fearSources(board, draft.actor, movement,
    new Set(heroes.flatMap((member, index) => member?.conditionIds?.includes('invisible') ? [index + 1] : [])),
    resources.conditionIds?.includes('blinded')).filter(token => !draft.targets.includes(token.id)) : []
  const holdLimit = spell.id === 'hold' ? sheet.level + draft.effect : undefined
  const sleepLimit = spell.id === 'sleep' ? 1 + sheet.level + draft.effect : undefined
  const controlLevel = spell.id === 'control' && (draft.delivery !== 'glyph' || draft.glyph) ? sheet.level + draft.effect : undefined
  const aquaPush = spell.id === 'aqua' && !draft.aqua
  const gustLimit = aquaPush || spell.id === 'gust' && !draft.gustFeather ? 1 + draft.effect : undefined
  const targetLimit = holdLimit ?? gustLimit
  const levels = targetLimit !== undefined || sleepLimit !== undefined || controlLevel !== undefined ? heroes.map(member => member?.level ?? null) : []
  const controlBlocked = (token: GmToken) => controlLevel !== undefined && !canControlTarget(board, token, controlLevel, levels)
  const sleepTotal = sleepLimit === undefined ? undefined : sleepTargetTotal(board, selected, levels)
  const aboveTargetLimit = targetLimit !== undefined && castSelectsTargets(draft)
    && selected.some(token => aquaPush ? !aquaPushAllowed(board, draft, token, levels, objectHolds)
      : (gustLimit === undefined || token.heroId !== draft.actor) && (spellTargetLevel(board, token, levels) ?? 0) > targetLimit)
  const test = castNeedsCheck(board, draft, selected)
  const marker = linkedToken(board, { id: draft.actor, type: 'hero' })
  const hex = board.grid?.mode === 'hex'
  const quote = quotedCast(sheet, draft, resources)
  const hint = !marker && !draft.glyph ? t('Posicione o conjurador no tabuleiro.', 'Place the caster on the map.')
    : quote?.prohibitingConditions.length ? t('Um estado impede a Conjuração.', 'A condition prevents casting.')
    : !draft.glyph && quote?.handsReady === false ? t('Libere as duas mãos ou empunhe um Foco na ficha.', 'Free both hands or equip a Trinket on the sheet.')
    : castNeedsPoint(draft.delivery) && (!draft.point || ((draft.delivery === 'line' || draft.delivery === 'cone') && draft.point.x === marker?.x && draft.point.y === marker?.y))
      ? t('Escolha o ponto ou a direção no mapa.', 'Choose the position or direction on the map.')
    : draft.point && (draft.delivery === 'cube' || draft.delivery === 'sphere') && !castPointVisible(board, draft.actor, draft.point, movement)
      ? t('Uma parede impede a visão do ponto marcado.', 'A wall blocks sight to the marked point.')
    : draft.aqua && (draft.delivery === 'cube' || draft.delivery === 'sphere') && hero.conditionIds?.includes('blinded')
      ? t('Você precisa enxergar o espaço escolhido.', 'You must see the chosen space.')
    : draft.aqua && !aquaAreaCells(board, draft, movement).length
      ? draft.aqua === 'drain' ? t('A área precisa conter água líquida.', 'The area must contain liquid water.')
        : t('A área precisa de espaço para receber água.', 'The area needs space to hold water.')
    : castSelectsTargets(draft) && !selected.length ? t('Escolha um alvo destacado no mapa ou na lista.', 'Choose a highlighted target on the map or in the list.')
    : draft.form && !chosenForm ? t('Escolha a forma da fera.', 'Choose the Beast form.')
    : !formFits ? t('Confira se a forma cabe no espaço do alvo e se ele é um protagonista da companhia.', 'Check whether the form fits the target’s space and whether that target is a company character.')
    : spell.id === 'fear' && !fearChoices.some(token => token.id === draft.fearSource)
      ? t('Escolha outro alvo visível como fonte do medo.', 'Choose another visible target as the source of fear.')
    : sleepLimit !== undefined && sleepTotal !== undefined && sleepTotal > sleepLimit && castUsesChoice(draft.delivery)
      ? t('Aumente o limite de Sono ou escolha menos alvos.', 'Increase the Sleep limit or choose fewer targets.')
    : castSelectsTargets(draft) && selected.some(controlBlocked)
      ? t('Dominação exige nível ou DV inferior ao nível efetivo e não supera imunidade a Enfeitiçado.',
        'Control requires a level or HD below your effective level and cannot bypass Charmed immunity.')
    : castAttacksCharmer(board, draft, selected.map(token => token.id), spellHeroConditions)
      ? t('O estado Enfeitiçado impede que você ataque quem o enfeitiçou.', 'While Charmed, you cannot attack your charmer.')
    : aboveTargetLimit ? t('Aumente o limite de níveis ou DV, ou escolha outro alvo.', 'Increase the level or HD limit, or choose another target.')
    : draft.spellId === 'missile' && draft.mode !== 'damage' && selected.length > 1
      ? t('Para distribuir projéteis entre vários alvos, resolva a Conjuração como ação livre.', 'To split bolts among multiple targets, resolve the casting as a free action.')
    : test && !skill ? t('A ficha precisa ter uma perícia de Conjuração para este teste.', 'The sheet needs a casting skill for this check.')
    : quote?.cast.exceedsLimit ? t('A Conjuração excede seu limite.', 'The cast exceeds your casting limit.')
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
  return <section className="solo-hero-attack solo-spell-cast" aria-label={t('Preparar Conjuração', 'Prepare cast')}>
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
          <select value={draft.spellId} disabled={!!draft.glyph} onChange={event => change(newCastDraft(draft.actor, event.currentTarget.value))}>
            {available.map(entry => <option key={entry.id} value={entry.id}>{displayName(language, entry)}</option>)}
          </select>
        </label>
        <label className="field">{t('Forma de Entrega', 'Delivery')}
          <select value={draft.delivery} disabled={!!draft.glyph} onChange={event => {
            const delivery = event.currentTarget.value as CastDraft['delivery']
            change(delivery === 'glyph' ? { ...newCastDraft(draft.actor, draft.spellId), delivery, mode: 'effect' }
              : { ...draft, delivery, steps: 0, width: 0, height: 0, areaFocus: undefined, point: undefined, targets: [], overrides: [],
                ...(spell.id === 'aqua' && { aqua: castUsesChoice(delivery) ? undefined : draft.aqua ?? 'fill', focus: false, effect: 0, push: 0 }) })
          }}>
            {[...immediateDeliveries, 'glyph'].map(id => <option key={id} value={id} disabled={hex && id !== 'touch' && id !== 'remote'}>
              {(english ? englishDeliveries : deliveries).find(delivery => delivery.id === id)?.name}</option>)}
          </select>
        </label>
        {spell.damageBase && <label className="field">{t('Aplicar', 'Apply')}
          <select value={draft.mode} onChange={event => {
            const mode = event.currentTarget.value as CastDraft['mode']
            change({ ...draft, mode, damage: 0, effect: 0, push: 0, focus: mode !== 'damage' && draft.focus,
              areaFocus: mode === 'damage' ? undefined : draft.areaFocus })
          }}>
            <option value="damage">{t('Dano', 'Damage')}</option>
            <option value="effect">{t('Efeito', 'Effect')}</option>
            <option value="both">{t('Dano e efeito', 'Damage and effect')}</option>
          </select>
        </label>}
        {spell.id === 'tempo' && <label className="field">{t('Alterar velocidade', 'Change speed')}
          <select value={draft.tempo ?? 'faster'} onChange={event => {
            const tempo = event.currentTarget.value
            if (isTempoDirection(tempo)) change({ ...draft, tempo })
          }}>
            <option value="faster">{t('Acelerar', 'Speed up')}</option>
            <option value="slower">{t('Desacelerar', 'Slow down')}</option>
          </select>
        </label>}
        {spell.id === 'freeze' && draft.mode !== 'damage' && <label className="field">{t('Efeito de Congelar', 'Freeze effect')}
          <select value={draft.freezeIce ? 'ice' : 'slow'} onChange={event =>
            change({ ...draft, freezeIce: event.currentTarget.value === 'ice' ? true : undefined })}>
            <option value="slow">{t('Reduzir velocidade e congelar água', 'Slow beings and freeze water')}</option>
            <option value="ice">{t('Criar objeto de gelo (manual)', 'Create an ice object (manual)')}</option>
          </select>
        </label>}
        {spell.id === 'aqua' && aquaUsesArea(draft.delivery) && <label className="field">{t('Efeito de Hidrocinese', 'Aqua effect')}
          <select value={draft.aqua ?? 'push'} onChange={event => {
            const value = event.currentTarget.value
            const aqua = isAquaMode(value) ? value : undefined
            change({ ...draft, aqua, targets: [], overrides: [], effect: 0, push: 0, focus: aqua === 'fill' && draft.focus })
          }}>
            {draft.delivery === 'aura' && <option value="push">{t('Empurrar alvos', 'Push targets')}</option>}
            <option value="fill">{t('Encher até o fim do feitiço', 'Fill until the spell ends')}</option>
            <option value="fill-lasting">{t('Encher e deixar a água', 'Fill and leave the water')}</option>
            <option value="drain">{t('Esvaziar a área', 'Drain the area')}</option>
          </select>
        </label>}
        {test && skills.length > 0 && <label className="field">{t('Perícia de Conjuração', 'Casting skill')}
          <select value={skill?.id} onChange={event => change({ ...draft, skill: event.currentTarget.value as CastDraft['skill'] })}>
            {skills.map(skill => <option key={skill.id} value={skill.id}>{t(...attackSkillName(skill.id))} · {skill.difficulty}</option>)}
          </select>
        </label>}
      </div>
      {draft.form && <div className="solo-attack-fields">
        <label className="field">{t('Forma da fera', 'Beast form')}
          <select value={draft.form.profileId} onChange={event => change({ ...draft,
            form: { profileId: event.currentTarget.value, variant: 0, continual: draft.form?.continual } })}>
            <option value="">{t('Escolha uma fera', 'Choose a Beast')}</option>
            {forms.map(profile => <option value={profile.id} key={profile.id}>{t(profile.name, profile.original)} · {profile.hd} {t('DV', 'HD')}</option>)}
          </select>
        </label>
        {variants.length > 1 && <label className="field">{t('Variante', 'Variant')}
          <select value={draft.form.variant} onChange={event => change({ ...draft, form: {
            profileId: draft.form!.profileId, variant: Number(event.currentTarget.value), continual: draft.form?.continual,
          } })}>{variants.map(({ size }, index) => <option key={size} value={index}>{beastSize(size, english)}</option>)}</select>
        </label>}
        {canKeepForm && <label className="solo-check-label"><input type="checkbox" checked={!!draft.form.continual} onChange={event =>
          change({ ...draft, focus: false, areaFocus: undefined, form: { ...draft.form!, continual: event.currentTarget.checked ? true : undefined } })} />
          {t('Duração contínua · Modo fera', 'Continual duration · Beast Mode')}</label>}
      </div>}
      {castNeedsPoint(draft.delivery) && !draft.glyph && <div className="solo-actions">
        <button type="button" className="button" aria-pressed={choosingPoint} onClick={choosePoint}>
          {draft.delivery === 'line' || draft.delivery === 'cone' ? t('Indicar direção no mapa', 'Aim on the map') : t('Marcar área no mapa', 'Place area on the map')}
        </button>
        {draft.point && <span>{t('Coluna', 'Column')} {draft.point.x + 1} · {t('Linha', 'Row')} {draft.point.y + 1}</span>}
      </div>}
      {spell.id === 'color' && selected.some(token => token.kind === 'object') && <label className="field">{t('Cor dos objetos', 'Object color')}
        <select value={draft.objectColor ?? 'purple'} onChange={event => {
          const objectColor = tokenColors.find(color => color === event.currentTarget.value)
          if (objectColor) change({ ...draft, objectColor })
        }}>
          {tokenColors.map(color => <option value={color} key={color}>{colorNames[color][language === 'en' ? 1 : 0]}</option>)}
        </select>
      </label>}
      {spell.id === 'fear' && <FearSourceField value={draft.fearSource} change={fearSource => change({ ...draft, fearSource })}
        choices={fearChoices.map(token => ({ id: token.id, name: castTargetName(board, token, names) || t('Objeto', 'Object') }))} />}
      {sleepLimit !== undefined && draft.delivery !== 'glyph' && <p>
        {t('Sono · Níveis ou DV no total', 'Sleep · Total levels or HD')} · {sleepTotal ?? '?'} / {sleepLimit}
        {sleepTotal === undefined && <> · {t('Há alvos com DV desconhecidos.', 'Some targets have unknown HD.')}</>}
        {sleepTotal !== undefined && sleepTotal > sleepLimit && <> · {t('Acima do limite.', 'Above the limit.')}</>}
      </p>}
      {holdLimit !== undefined && <p>{t('Limite de Imobilizar', 'Hold limit')} · {holdLimit} {t('níveis ou DV', 'levels or HD')}</p>}
      {controlLevel !== undefined && <p>{t('Dominação · Nível ou DV do alvo menor que', 'Control · Target level or HD below')} {controlLevel}.
        {selected.some(token => token.kind === 'object') && <> {t('Descreva como manipula o objeto. O feitiço não pode erguê-lo.',
          'Describe how you manipulate the object. The spell cannot lift it.')}</>}</p>}
      {spell.id === 'gust' && <label className="field">{t('Efeito da Rajada', 'Gust effect')}
        <select value={draft.gustFeather ? 'feather' : 'push'} onChange={event => {
          const feather = event.currentTarget.value === 'feather'
          change({ ...draft, gustFeather: feather ? true : undefined, effect: feather ? 0 : draft.effect, push: feather ? 0 : draft.push })
        }}>
          <option value="push">{t('Empurrar', 'Push')}</option>
          <option value="feather">{t('Pluma · Amortecer queda', 'Feather · Slow a fall')}</option>
        </select>
      </label>}
      {gustLimit !== undefined && <p>{t('Empurrão', 'Push')} · {formatDistance(5 * (1 + draft.push), language === 'en', true)} · {t('Até', 'Up to')} {gustLimit}
        {' '}{aquaPush ? t('em nível, DV ou Espaços', 'in level, HD or Slots') : t('níveis ou DV', 'levels or HD')}</p>}
      {castSelectsTargets(draft) && eligible.length > 0 && <fieldset className="solo-spell-targets">
        <legend>{t('Alvos', 'Targets')} · {selected.length}{draft.delivery !== 'aura' && '/' + castTargetLimit(draft)}</legend>
        {eligible.map(token => {
          const level = aquaPush ? aquaPushSize(board, token, levels)
            : (targetLimit !== undefined || controlLevel !== undefined) && token.kind !== 'object' ? spellTargetLevel(board, token, levels) : undefined
          const ineligible = controlBlocked(token)
          const blocked = ineligible || aquaPush && !aquaPushAllowed(board, draft, token, levels, objectHolds)
          return <label className="solo-check-label" key={token.id}>
            <input type="checkbox" checked={draft.targets.includes(token.id)} disabled={blocked && !draft.targets.includes(token.id)}
              onChange={() => change(toggleCastTarget(draft, token.id))} />
            {castTargetName(board, token, names) || t('Objeto', 'Object')}
            {ineligible && <small>{level === undefined ? t(' · Nível ou DV desconhecido', ' · Level or HD unknown')
              : level >= controlLevel! ? t(' · Acima do limite', ' · Above the limit') : t(' · Imune a Enfeitiçado', ' · Immune to Charmed')}</small>}
            {targetLimit !== undefined && token.kind !== 'object' && (level === undefined
              ? <small>{t(' · DV desconhecidos', ' · HD unknown')}</small>
              : level > targetLimit && <small>{t(' · Acima do limite', ' · Above the limit')}</small>)}
          </label>
        })}
      </fieldset>}
      {!castSelectsTargets(draft) && selected.length > 0 && <p>{t('Na área', 'In the area')} · {selected.map(token => castTargetName(board, token, names) || t('Objeto', 'Object')).join(', ')}</p>}
      {draft.glyph && <p>{t('Glifo', 'Glyph')} · {t('Coluna', 'Column')} {(draft.point?.x ?? 0) + 1} · {t('Linha', 'Row')} {(draft.point?.y ?? 0) + 1}</p>}
      {canFocusCast(spell, draft.mode) && (!draft.aqua || draft.aqua === 'fill') && !draft.form?.continual && !resources.conditionIds?.includes('dazed') && <label className="solo-check-label">
        <input type="checkbox" checked={draft.focus} onChange={event => change({ ...draft, focus: event.currentTarget.checked,
          areaFocus: event.currentTarget.checked ? draft.areaFocus : undefined })} />
        {t('Manter Concentração se a Conjuração funcionar', 'Focus if the cast succeeds')}
      </label>}
      {draft.focus && !draft.aqua && castNeedsPoint(draft.delivery) && <label className="solo-check-label">
        <input type="checkbox" checked={!!draft.areaFocus} onChange={event => change({ ...draft, areaFocus: event.currentTarget.checked ? true : undefined })} />
        {t('O efeito permanece na área e pode atingir quem entrar', 'The effect stays in the area and can affect beings that enter')}
      </label>}
      <details className="solo-guide-details" open={advanced} onToggle={event => setAdvanced(event.currentTarget.open)}>
        <summary>{t('Amplificação e circunstâncias', 'Upcasting and circumstances')}</summary>
        <div className="solo-attack-fields">
          {options.deliveryUpcast && number('steps', draft.delivery === 'remote' ? t('Alvos adicionais', 'Additional targets') : t('Ampliações da entrega', 'Delivery increments'))}
          {draft.delivery === 'line' && options.deliveryUpcast && number('width', t('Ampliações de largura', 'Width increments'))}
          {draft.delivery === 'line' && options.deliveryUpcast && number('height', t('Ampliações de altura', 'Height increments'))}
          {options.damage && !options.spell?.archwizard && number('damage', t('Dados de dano adicionais', 'Additional damage dice'))}
          {(options.effect === 'linear' || options.effect === 'enchant' || options.effect === 'push' && !draft.gustFeather && !draft.aqua) && number('effect', t('Mana para amplificar o efeito', 'Mana to upcast the effect'))}
          {options.effect === 'push' && !draft.gustFeather && !draft.aqua && number('push', t('Ampliações de distância', 'Distance increments'))}
          {options.isSorcerer && number('hpPayment', t('PV usados como Mana', 'HP used as Mana'))}
          {test && <label className="field">{t('Circunstância', 'Circumstance')}
            <select value={draft.circumstance} onChange={event => change({ ...draft, circumstance: event.currentTarget.value as CastDraft['circumstance'] })}>
              <option value="normal">{t('Nenhuma', 'None')}</option><option value="favor">{t('Vantagem', 'Favor')}</option>
              <option value="hinder">{t('Desvantagem', 'Hinder')}</option>
            </select>
          </label>}
        </div>
        {options.elven && !draft.glyph && <label className="solo-check-label">
          <input type="checkbox" checked={draft.discount} onChange={event => change({ ...draft, discount: event.currentTarget.checked })} />
          {t('Aplicar desconto élfico', 'Apply elven discount')}
        </label>}
        <label className="solo-check-label">
          <input type="checkbox" checked={draft.complex} onChange={event => change({ ...draft, complex: event.currentTarget.checked })} />
          {t('Há um objeto complexo adicional', 'There is an additional complex object')}
        </label>
        <label className="solo-check-label">
          <input type="checkbox" checked={!!draft.unwilling} onChange={event => change({ ...draft, unwilling: event.currentTarget.checked ? true : undefined })} />
          {t('Há um alvo involuntário adicional', 'There is an additional unwilling target')}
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
      {vapours && test && <p className="quiet">{t('Desvantagem pelos vapores da mina.', 'Hinder from mine fumes.')}</p>}
      {mist && test && <p className="quiet">{t('Desvantagem pela Névoa.', 'Hinder from Mist.')}</p>}
      {hint && <p role="status">{hint}</p>}
      <div className="solo-actions">
        <button type="submit" className="button solo-primary" disabled={!!hint || busy || hero.hp === 0}>
          {test ? <Dices size={16} aria-hidden="true" /> : <Sparkles size={16} aria-hidden="true" />}
          {draft.glyph ? test ? t('Disparar Glifo · d20', 'Trigger Glyph · d20') : t('Disparar Glifo', 'Trigger Glyph')
            : test ? t('Rolar Conjuração · d20', 'Roll cast check · d20') : t('Preparar efeito', 'Prepare effect')}</button>
        <button type="button" className="text-button" onClick={close}>{t('Voltar ao tabuleiro', 'Back to tactical board')}</button>
      </div>
    </form>
  </section>
}

function GlyphSetup({ board, heroes, draft, change, choosePoint, choosingPoint, submit, close, glyphs, movement }: Props) {
  const t = useT()
  const language = useLanguage()
  const [busy, setBusy] = useState(false)
  const hero = heroes[draft.actor - 1]
  const casting = hero?.casting
  if (!casting) return null
  const { sheet, resources } = casting
  const options = castingOptions(sheet, draft.spellId, 'glyph', 'effect')
  const spells = options.spell?.archwizard || sheet.heroClass?.id === 'wizard' && sheet.level >= 10
    ? [...tacticalSpells.values()] : sheet.spells.map(({ entry }) => entry)
  const quote = quotedCast(sheet, draft, resources)
  const cost = quote?.prep
  const marker = linkedToken(board, { id: draft.actor, type: 'hero' })
  const snareroot = options.snareroot && !glyphs.some(entry => entry.actor === draft.actor && entry.snareroot)
  const warning = !marker ? t('Posicione o conjurador no tabuleiro.', 'Place the caster on the map.')
    : quote?.prohibitingConditions.length ? t('Um estado impede o preparo.', 'A condition prevents preparation.')
    : quote?.handsReady === false ? t('Libere as duas mãos ou empunhe um Foco na ficha.', 'Free both hands or equip a Trinket on the sheet.')
    : draft.point && !glyphSiteAllowed(board, draft.point, glyphs) ? t('Escolha um quadrado a mais de 5 pés de outro Glifo.', 'Choose a square more than 5 feet from another Glyph.')
    : draft.point && !castPointVisible(board, draft.actor, draft.point, movement) ? t('Uma parede impede a visão do ponto marcado.', 'A wall blocks sight to the marked point.')
    : !cost || cost.exceedsLimit || cost.exceedsPool || cost.missingMana || cost.hp >= (resources.currentHp ?? 0)
      ? t('Confira a Mana, os PV e o limite de conjuração.', 'Check Mana, HP, and your casting limit.') : undefined
  return <section className="solo-hero-attack solo-spell-cast" aria-label={t('Preparar Glifo', 'Prepare Glyph')}>
    <h4>{t('Preparar Glifo', 'Prepare Glyph')} · {hero?.name}</h4>
    <form onSubmit={async event => {
      event.preventDefault()
      if (busy || warning || !draft.point) return
      setBusy(true)
      try { if (await submit(draft)) close() } finally { setBusy(false) }
    }}>
      <div className="solo-attack-fields">
        <label className="field">{t('Feitiço', 'Spell')}
          <select value={draft.spellId} onChange={event => change({ ...newCastDraft(draft.actor, event.currentTarget.value), delivery: 'glyph', mode: 'effect', point: draft.point })}>
            {spells.map(spell => <option key={spell.id} value={spell.id}>{displayName(language, spell)}</option>)}
          </select>
        </label>
        <label className="field">{t('Forma de entrega', 'Delivery')}
          <select value="glyph" onChange={event => change({ ...newCastDraft(draft.actor, draft.spellId), delivery: event.currentTarget.value as CastDraft['delivery'] })}>
            {[...immediateDeliveries, 'glyph'].map(id => <option key={id} value={id}>
              {(language === 'en' ? englishDeliveries : deliveries).find(delivery => delivery.id === id)?.name}</option>)}
          </select>
        </label>
        {options.isSorcerer && <label className="field">{t('PV usados como Mana', 'HP used as Mana')}
          <input type="number" min="0" max="2" value={draft.hpPayment}
            onChange={event => change({ ...draft, hpPayment: Number(event.currentTarget.value) })} />
        </label>}
      </div>
      <div className="solo-actions">
        <button type="button" className="button" aria-pressed={choosingPoint} onClick={choosePoint}>{t('Marcar Glifo no mapa', 'Place Glyph on the map')}</button>
        {draft.point && <span>{t('Coluna', 'Column')} {draft.point.x + 1} · {t('Linha', 'Row')} {draft.point.y + 1}</span>}
      </div>
      {!draft.snareroot && !resources.conditionIds?.includes('dazed') && <label className="solo-check-label">
        <input type="checkbox" checked={draft.focus} onChange={event => change({ ...draft, focus: event.currentTarget.checked })} />
        {t('Manter o Glifo por Concentração', 'Maintain the Glyph with Focus')}
      </label>}
      {snareroot && <label className="solo-check-label">
        <input type="checkbox" checked={!!draft.snareroot} onChange={event => change({ ...draft,
          snareroot: event.currentTarget.checked ? true : undefined, focus: false, discount: false, hpPayment: 0 })} />
        {t('Usar Armadilheiro de raízes · 0 Mana', 'Use Snareroot Trapper · 0 Mana')}
      </label>}
      {options.elven && !draft.snareroot && <label className="solo-check-label">
        <input type="checkbox" checked={draft.discount} onChange={event => change({ ...draft, discount: event.currentTarget.checked, hpPayment: 0 })} />
        {t('Aplicar desconto élfico', 'Apply elven discount')}
      </label>}
      {cost && <p><strong>{cost.mana} Mana</strong>{cost.hp > 0 && ' + ' + cost.hp + t(' PV', ' HP')} · {t('Ação', 'Action')}</p>}
      {warning && <p role="status">{warning}</p>}
      <div className="solo-actions">
        <button className="button solo-primary" disabled={busy || !!warning || !draft.point}>{t('Preparar Glifo', 'Prepare Glyph')}</button>
        <button type="button" className="text-button" onClick={close}>{t('Voltar ao tabuleiro', 'Back to tactical board')}</button>
      </div>
    </form>
  </section>
}

export function SpellFocusControls({ board, movement, focus, hero, heroes, ready, inspect, start, end }: {
  board: GmEncounter; movement?: CombatMovement; focus: FocusSpell; hero: HeroLink; heroes: readonly (HeroLink | undefined)[]
  ready: boolean; inspect: () => void; start: (selection: FocusSelection) => Promise<boolean>; end: () => Promise<boolean>
}) {
  const language = useLanguage()
  const t = useT()
  const [busy, setBusy] = useState(false)
  const [extra, setExtra] = useState(0)
  const [luck, setLuck] = useState(false)
  const [skill, setSkill] = useState<FocusSelection['skill']>()
  const dazed = !!hero.conditionIds?.includes('dazed')
  const review = nextFocusReview(board, focus, movement, dazed)
  const mist = useContext(MistCheckContext)(hero.id)
  const vapours = useContext(VapourCheckContext)(hero.id)
  const spell = tacticalSpells.get(focus.plan.spellId)!
  const names = heroes.map(member => member?.name ?? '')
  const affected = focusTargets(board, focus, movement).map(token => castTargetName(board, token, names)).filter(Boolean)
  const newcomer = review?.entrant === undefined ? undefined : review.targets.find(token => token.id === review.entrant)
  const blocked = focusBlocked(hero.conditionIds) || hero.hp === 0
  const used = board.acted?.heroIds.includes(focus.plan.actor) ?? false
  const casting = hero.casting!
  const skills = review?.check ? castSkills(casting.sheet, spell.id).filter(choice => !focus.plan.skill || focus.plan.skill === choice.id) : []
  const activeSkill = skills.find(choice => choice.id === skill) ?? skills[0]
  const amplify = !!review?.check && canUpcastFocus(focus, casting.sheet)
  const cost = (review?.cost ?? 0) + (amplify ? extra : 0)
  const limit = (casting.sheet.castMax ?? 0) + (casting.resources.castMaxModifier ?? 0)
  const error = blocked ? t('O estado do personagem interrompe a Concentração.', 'The character’s condition breaks Focus.')
    : review && dazed && used ? t('Atordoado exige uma Ação para manter a Concentração.', 'Dazed requires an available Action to maintain Focus.')
    : review?.check && !activeSkill ? t('A perícia usada para este feitiço está indisponível na ficha.', 'The casting skill for this spell is unavailable.')
    : cost > (hero.mana ?? 0) ? t('Mana insuficiente para manter a Concentração.', 'Not enough Mana to maintain Focus.')
    : amplify && extra > 0 && cost > limit ? t('O dano adicional excede o limite de conjuração.', 'The extra damage exceeds the casting limit.')
    : undefined
  const perform = async (call: () => Promise<boolean>) => {
    if (busy) return
    setBusy(true)
    try { await call() } finally { setBusy(false) }
  }
  return <section className="solo-focus-card" aria-label={t('Concentração de ', 'Focus for ') + hero.name}>
    <h4>{hero.name} · {displayName(language, spell)}</h4>
    {!!affected.length && <p>{affected.join(', ')}</p>}
    {review ? <p>{newcomer ? t('Novo alvo involuntário', 'New unwilling target') + ' · ' + castTargetName(board, newcomer, names)
      : t('Manutenção da rodada', 'Round upkeep')}{' · '}{cost} Mana{review.check && ' · d20'}{dazed && t(' · Usa uma Ação', ' · Uses an Action')}</p>
      : <p>{t('Concentração ativa', 'Focus active')}</p>}
    {vapours && review?.check && <p className="quiet">{t('Desvantagem pelos vapores da mina.', 'Hinder from mine fumes.')}</p>}
    {mist && review?.check && <p className="quiet">{t('Desvantagem pela Névoa.', 'Hinder from Mist.')}</p>}
    {error && <p role="status">{error}</p>}
    {ready && review && !blocked && (amplify || review.check) && <details className="solo-guide-details">
      <summary>{t('Opções de manutenção', 'Upkeep options')}</summary>
      {review.check && skills.length > 1 && <label className="field">{t('Perícia de conjuração', 'Casting skill')}
        <select value={activeSkill?.id} onChange={event => setSkill(event.currentTarget.value as FocusSelection['skill'])}>
          {skills.map(option => <option value={option.id} key={option.id}>{t(...attackSkillName(option.id))} · {option.difficulty}</option>)}
        </select>
      </label>}
      {amplify && <label className="field">{t('Dados de dano por Mana gasto', 'Damage dice per Mana spent')}
        <input type="number" min={0} max={30} value={extra} onChange={event => setExtra(Number(event.currentTarget.value))} />
      </label>}
      {review.check && !!hero.luck && <label className="solo-check-label"><input type="checkbox" checked={luck} onChange={event => setLuck(event.currentTarget.checked)} />
        {t('Gastar 1 Sorte para obter Vantagem', 'Spend 1 Luck for Favor')}</label>}
    </details>}
    <div className="solo-actions">
      {review && <button type="button" className="button solo-primary" disabled={busy || !ready || !!error || used && review.entrant === undefined}
        onClick={() => void perform(() => start({ key: focus.key, damage: amplify ? extra : 0, spendLuck: !!review.check && !!hero.luck && luck, skill: activeSkill?.id, action: dazed }))}>
        {review.check && <Dices size={16} aria-hidden="true" />}{t('Manter Concentração', 'Maintain Focus')}
      </button>}
      <button type="button" className="button" disabled={busy} onClick={() => void perform(end)}>{t('Encerrar Concentração', 'Drop Focus')}</button>
      {error && <button type="button" className="text-button" onClick={inspect}>{t('Abrir ficha', 'Open sheet')}</button>}
    </div>
  </section>
}

export function CastResolution({ board, cast, heroes, send, finish, protectedEnemies, wardOptions }: {
  board: GmEncounter; cast: TacticalCast; heroes: readonly (HeroLink | undefined)[]
  protectedEnemies?: ReadonlySet<number>
  wardOptions: WardOptionsForHit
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
  return <section className="solo-hero-attack solo-spell-cast" aria-label={plan.upkeep ? t('Resolver manutenção', 'Resolve Focus upkeep') : t('Resolver Conjuração', 'Resolve cast')}>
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
          const hero = token.heroId === undefined ? undefined : heroes[token.heroId - 1]
          const damage = enemy ? castEnemyHarm(enemy, cast, target, Number(protectedEnemies?.has(enemy.id) ?? false))
            : castHarm(cast, target, hero?.armor ?? 0, hero?.draconicElement, hero)
          const name = castTargetName(board, token, names) || t('Objeto', 'Object')
          const reaction = cast.wards?.find(ward => ward.target === target.token)?.reaction
          const wardHit: WardHit = { type: 'cast', key: cast.key, target: target.token }
          const wards = wardOptions(wardHit)
          return <li key={target.token}>{name} · {target.relation === 'guided'
            ? t('Aplique o dano pelo perfil após confirmar.', 'Apply damage from the profile after confirming.')
            : target.relation === 'immune' ? t('Imune', 'Immune') : damage + t(' de dano', ' damage')}
            {reaction ? <WardReactionResult reaction={reaction} caster={heroes[reaction.actor - 1]?.name} />
              : wards.length > 0 && <WardReactionControls options={wards} hit={wardHit} target={name} saving={busy} send={command => action(() => send(command))} />}
          </li>
        })}
      </ul>
    </div> : null}
    {effect && <div className="solo-consequence">
      <strong>{t('Efeito do feitiço', 'Spell effect')}</strong>
      {mesmerQualifies(cast) && <p>{t('Hipnotista · Escolha o que cada alvo afetado fará no próximo turno.',
        'Mesmer · Choose what each affected target does on their next turn.')}</p>}
      {spell.id === 'burn' && <p>{t('Em Chamas causa dano no início do turno de cada alvo afetado. A Mesa rola o Dado Regressivo e atualiza os PV.',
        'Burning deals damage at the start of each affected target’s turn. The table rolls the countdown die and updates HP.')}</p>}
      {spell.id === 'cure' && <p>{t('A Mesa encerra Cego e Enjoado. Acompanhe a imunidade temporária conforme a duração.',
        'The table ends Blinded and Sickened. Track the temporary immunity for the spell’s duration.')}</p>}
      {plan.tracksWard && <p>{t('A Mesa aplica +1 de Armadura aos alvos durante o efeito.',
        'The table applies +1 Armor to the targets for the duration.')}</p>}
      {plan.tempo && <p>{t('Velocidade', 'Speed')} · {plan.tempo === 'faster' ? '+' : '−'}{formatDistance(5 * (1 + plan.effect), language === 'en', true)}</p>}
      {plan.gust && <p>{t('A Mesa empurra as criaturas dentro do limite até o primeiro obstáculo. Consulte a descrição do feitiço para objetos e alvos com DV desconhecidos.',
        'The table pushes eligible creatures up to the first obstacle. Use the spell description for objects and targets with unknown HD.')}</p>}
      {plan.gustFeather && <p>{t('A queda do alvo Médio ou menor é amortecida durante a duração do feitiço.', 'A falling Medium or smaller target descends gently for the spell’s duration.')}</p>}
      {plan.aqua && <p>{plan.aqua === 'drain' ? t('A água líquida é removida da área.', 'Liquid water is removed from the area.')
        : plan.aqua === 'fill-lasting' ? t('A água permanece no mapa depois do feitiço.', 'The water remains on the map once the spell ends.')
          : t('A água seca quando o feitiço termina.', 'The water dries when the spell ends.')}</p>}
      {plan.tracksFreeze && <p>{t('Velocidade dos seres atingidos', 'Affected beings’ speed')} · −{formatDistance(10, language === 'en', true)}</p>}
      {plan.tracksSludge && <p>{t('A Gosma cria terreno difícil durante o efeito.', 'Goop creates Difficult Terrain for its duration.')}
        {plan.dice && ' ' + t('Quem começar o turno na Gosma sofre d6 de Ácido.', 'Beings that start their turn in the Goop take d6 Acid damage.')}
        {rolled?.benefit === 'spell' && ' ' + t('O crítico deixa os alvos Contidos.', 'The critical makes the targets Restrained.')}</p>}
      {plan.tracksBlink && <p>{t('Selecione um alvo no mapa e escolha Teletransporte no tipo de movimento.',
        'Select a target on the map and choose Blink as its movement type.')}</p>}
      {plan.tracksZap && <p>{rolled?.benefit === 'spell'
        ? t('A Mesa aplica Paralisado aos alvos suscetíveis ao choque.', 'The table applies Paralyzed to targets susceptible to shock.')
        : t('A Mesa aplica Atordoado aos alvos suscetíveis ao choque.', 'The table applies Dazed to targets susceptible to shock.')}</p>}
      {plan.sleep && <p>{t('Sono deixa os alvos inconscientes até receberem dano, serem acordados ou o efeito acabar.',
        'Sleep leaves targets unconscious until they take damage, are shaken awake, or the effect ends.')}</p>}
      {plan.hold && <p>{rolled?.benefit === 'spell'
        ? t('O efeito dura um minuto (6 rodadas).', 'The effect lasts 1 minute (6 rounds).')
        : t('Imobilizar paralisa seres dentro do limite e fixa objetos no mapa.', 'Hold paralyzes beings within its limit and secures objects on the map.')}</p>}
      <SpellText entry={spell} showDamage={false} />
      {plan.focus && !plan.upkeep && <p>{t('A Concentração aparece no tabuleiro após confirmar. A Mesa indica o custo e o teste quando forem devidos.',
        'Focus appears on the board after confirmation. The table shows the cost and check when they are due.')}</p>}
    </div>}
    {plan.upkeep && !hit && <p>{t('A falha encerra a Concentração e o custo é debitado.', 'Failure ends Focus and the cost is spent.')}</p>}
    <p>{t('Ao confirmar', 'On confirmation')} · {plan.price} Mana{plan.hpPayment > 0 && ' + ' + plan.hpPayment + t(' PV', ' HP')}
      {castLuckSpent(cast) > 0 && ' · −' + castLuckSpent(cast) + t(' Sorte', ' Luck')}</p>
    {!pendingDice && <button type="button" className="button solo-primary" disabled={busy} onClick={() => void action(() => finish(cast.key))}>
      {plan.upkeep ? t('Confirmar manutenção', 'Confirm Focus upkeep') : t('Confirmar Conjuração', 'Confirm cast')}</button>}
  </section>
}
