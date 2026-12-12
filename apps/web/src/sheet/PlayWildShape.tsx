import { potionAttackDamage } from '@vagabond/domain/item-use'
import { useState } from 'react'
import Button from '@mui/material/Button'
import { PawPrint } from 'lucide-react'
import { isPreparationDelivery, planConcentration } from '@vagabond/domain/concentration'
import { polymorphFormsAt } from '@vagabond/domain/player-creatures'
import { modifierTotal, sheetConditionEffects, trackConcentration } from '@vagabond/domain/sheet-tracking'
import type { SheetTracking } from '@vagabond/domain/sheet-tracking'
import { feetPerSquare, formatDistance, formatSquares, formatTravelDistance } from '@vagabond/domain/distance'
import { gmCreatureSpeeds, gmMovementModes } from '@vagabond/domain/gm-speed'
import { beastRuleText, beastSize, beastStatText, parseBeastAttack } from './beast-display'
import type { CreatureProfile } from '@vagabond/rulebook/creature-profiles'
import { creatureActions } from '@vagabond/rulebook/creature-actions'
import type { Character } from '@vagabond/domain/character'
import { titleCase } from '@vagabond/rulebook/editorial-names'
import { MechanicalText } from './MechanicalText'
import { Section, TextBlocks } from './controls'
import { displayName, englishSkills, useLanguage, useT } from './language'
import type { SheetProps } from './PeopleSheet'
import { PlayDialog } from './PlayDialog'
import { CreaturePicker } from './CreaturePicker'
import { RuleMarkers } from './RuleMarker'
import { archetypeIcons } from './ClassIndicators'
import { RollTrigger } from './RollTrigger'
import { openQuickDice } from './QuickDiceRoller'
import { structuredAttackPool } from '@vagabond/domain/quick-roll'
import { damageRollText, printedDamageRoll } from '@vagabond/domain/attack-dice'
import { savageryBonus } from '@vagabond/rulebook/beasts'
import { speedIcons } from './speed-icons'

const polymorph = 'polymorph'

export function PlayWildShape({ sheet, state, change, shape }: SheetProps & { shape?: CreatureProfile }) {
  const t = useT()
  const language = useLanguage()
  const [pending, setPending] = useState<string>()
  const knowsPolymorph = sheet.spells.some(({ entry }) => entry.id === polymorph)
  if (!shape && !knowsPolymorph) return null
  const druid = sheet.features.some(({ id }) => id === 'feral-shift')

  const tracking = state.tracking
  const active = tracking?.concentration ?? []
  const blocker = sheetConditionEffects(sheet, tracking, shape).focusBlocker
  const forms = polymorphFormsAt(sheet.level, druid)
  const pickerForms = shape && !forms.some(({ id }) => id === shape.id) ? [...forms, shape] : forms
  const choice = forms.find(({ id }) => id === pending)
  const plan = planConcentration(sheet, active, polymorph)
  const label = t('Forma da fera', 'Beast form')
  const record = (id: string) => {
    if (!plan.next || blocker) return
    const prior = isPreparationDelivery(tracking?.concentrationDeliveries?.[polymorph])
      ? trackConcentration(tracking, active.filter((entry) => entry !== polymorph)) : tracking
    change({ tracking: { ...trackConcentration(prior, plan.next), wildShape: id, polymorphEffect: undefined } })
    setPending(undefined)
  }
  const revert = () => {
    if (tracking?.potionForm) {
      change({ tracking: { ...tracking, potionForm: undefined } })
      return
    }
    change({ tracking: { ...trackConcentration(tracking, active.filter((id) => id !== polymorph)),
      wildShape: undefined, polymorphEffect: undefined } })
    setPending(undefined)
  }

  const size = shape && shape.size !== 'Medium' && (shape.size === '[Small/Medium]'
    ? t('Pequeno ou médio', 'Small or Medium') : beastSize(shape.size, language === 'en'))

  return <Section id="forma-selvagem-jogo" title={tracking?.potionForm ? t('Poção de Metamorfose', 'Polymorph Potion') : druid ? t('Forma Selvagem', 'Wild Shape') : t('Metamorfose', 'Polymorph')}
    icon={<PawPrint size={20} aria-hidden="true" />} active={!!shape}
    lead={shape && <span className="play-heading-actions">
      {tracking?.potionForm && <span className="play-shape-size">{t('1 hora', '1 Hour')}</span>}
      {!tracking?.potionForm && tracking?.polymorphEffect?.duration === 'continual' && <span className="play-shape-size">{t('Contínua', 'Continual')}</span>}
      {!tracking?.potionForm && tracking?.polymorphEffect?.duration === 'round' && <span className="play-shape-size">{t('Até o fim da rodada', 'Until the end of the Round')}</span>}
      {size && <span className="play-shape-size"><span className="sr-only">{t('Tamanho', 'Size')} </span>{size}</span>}
      <button type="button" className="play-calculator-button" onClick={revert}
        aria-label={t('Voltar à forma original', 'Return to original form')}>
        {t('Forma original', 'Original form')}
      </button>
    </span>}>
    <CreaturePicker label={label} prompt={t('Escolher uma fera', 'Choose a Beast')} showLabel={false}
      profiles={pickerForms} use="druid" value={shape?.id ?? ''} disabled={!knowsPolymorph || !!blocker || !plan.next}
      onChange={(id) => {
        if (blocker || !plan.next || !forms.some((form) => form.id === id)) return
        if (plan.replaces) setPending(id)
        else record(id)
      }} />
    {blocker && <p className="quiet" role="status">{t('Um estado ativo impede a Concentração.', 'An active condition prevents Focus.')}</p>}
    {shape && <PlayBeastRules shape={shape} sheet={sheet} kind="abilities" />}
    {choice && <PlayDialog title={t('Assumir forma', 'Assume form')} mechanic="wild" open onClose={() => setPending(undefined)} footer={
      <Button variant="contained" disabled={!!blocker || !plan.next} onClick={() => record(choice.id)}>
        {t('Trocar concentração', 'Replace Focus')}
      </Button>
    }>
      <p>{t(`Assumir a forma de ${displayName(language, choice)} encerra sua concentração anterior.`,
        `Assuming the form of ${displayName(language, choice)} ends your previous Focus.`)}</p>
    </PlayDialog>}
  </Section>
}

export function PlayBeastRules({ shape, kind, sheet, tracking }: {
  shape: CreatureProfile; kind: 'actions' | 'abilities'; sheet: Character; tracking?: SheetTracking
}) {
  const t = useT()
  const language = useLanguage()
  const entries = shape.beast ? shape.beast[kind].map((entry) => beastRuleText(entry[language]))
    : (creatureActions[shape.id]?.[kind] ?? []).map((entry) => entry[language])
  const castingSkill = tracking?.polymorphEffect ? tracking.polymorphEffect.skill : sheet.heroClass?.casting?.skill
  const casting = kind === 'actions' && sheet.countPerk('shapechanger') > 0 && sheet.skillList.find(({ id }) => id === castingSkill)
  const savagery = sheet.features.some(({ id }) => id === 'druid-savagery') ? savageryBonus(sheet.level) : 0
  if (kind === 'abilities') {
    const abilities = entries.map(({ name, text }) => ({ id: `beast:${name}`, name, text, source: displayName(language, shape) }))
    return abilities.length > 0 && <div className="play-beast-rules">
      <h3>{t('Habilidades da fera', 'Beast Abilities')}</h3>
      <TextBlocks entries={abilities} />
    </div>
  }
  return <div className="play-beast-rules">
    {entries.length > 0 ? <ul className="play-attacks" aria-label={t('Ações da fera', 'Beast Actions')}>
      {entries.map(({ name, text }) => {
        const [title, qualifier] = name.split(/\s+\[([^\]]+)\]$/, 2)
        const rule = [qualifier, text].filter(Boolean).join(' · ')
        const parsed = parseBeastAttack(rule)
        const ranged = !!parsed?.ranged
        const attack = !!parsed
        const rollTitle = attack && t(`Abrir ${titleCase(title)} no rolador de dados`, `Open ${titleCase(title)} in the dice roller`)
        const baseDamage = printedDamageRoll(parsed?.damage)
        const damage = baseDamage && potionAttackDamage({ ...baseDamage, bonus: (baseDamage.bonus ?? 0) + savagery }, tracking, !!parsed?.ranged)
        const rollBeast = () => openQuickDice(damage ? structuredAttackPool(damage) : [{ sides: 20, count: 1 }])
        return <li key={name}>
          <h3><RollTrigger roll={rollTitle} onRoll={rollBeast}>
            <span className="marked-title play-attack-title">
              {attack && <span aria-hidden="true"><RuleMarkers full tooltips={false} markers={[ranged
                ? { icon: archetypeIcons.ranged, tone: 'ranged', label: t('À distância', 'Ranged') }
                : { icon: PawPrint, tone: 'exploration', label: t('Ataque da fera', 'Beast attack') }]} /></span>}
              <span><MechanicalText interactive={!attack} text={titleCase(title)} /></span>
            </span>
          </RollTrigger></h3>
          {parsed?.damage && <span className="play-attack-damage"><RollTrigger secondary roll={rollTitle} onRoll={rollBeast}>
            <strong>{damage ? damageRollText(damage) : parsed.damage}</strong></RollTrigger></span>}
          {casting && <div className="play-attack-checks" aria-label={t('Teste para Ações da fera', 'Beast Action Check')}>
            <RollTrigger secondary roll={rollTitle} onRoll={rollBeast}>
              {language === 'en' ? englishSkills[casting.id] : casting.name} <strong>{casting.difficulty ?? '—'}</strong>
            </RollTrigger>
          </div>}
          {parsed && (parsed.qualifiers.length > 0 || savagery > 0) && <div className="play-attack-tags">
            {savagery > 0 && <span>{t('Selvageria · Relíquia', 'Savagery · Relic')}</span>}
            {parsed.qualifiers.map((qualifier) => <span key={qualifier}><MechanicalText text={qualifier} /></span>)}
          </div>}
          {(parsed ? parsed.effect : rule) && <p className="play-beast-action-text">
            <MechanicalText text={parsed ? parsed.effect : rule} />
          </p>}
        </li>
      })}
    </ul> : <p className="quiet">{t('Nenhuma Ação especial listada para esta forma.', 'No special Actions listed for this form.')}</p>}
  </div>
}

export function PlayBeastSpeeds({ shape, tracking, blocked }: { shape: CreatureProfile; tracking?: SheetTracking; blocked: boolean }) {
  const t = useT()
  const english = useLanguage() === 'en'
  const labels = {
    walk: t('Caminhada', 'Walk'), climb: t('Escalada', 'Climb'), cling: t('Aderir', 'Cling'),
    swim: t('Natação', 'Swim'), fly: t('Voo', 'Fly'), glide: t('Planar', 'Glide'), phase: t('Movimento em fase', 'Phase'),
  }
  const speed = shape.stats.Speed
  const modifier = modifierTotal(tracking, 'speed')
  const variants = shape.size === '[Small/Medium]' ? ['Small', 'Medium'] : [shape.size]
  const movements = variants.map((size, index) => ({ size, modes: gmCreatureSpeeds(speed ?? '', index) }))
  const values = (measure: (modes: (typeof movements)[number]['modes']) => number | undefined,
    format: (value: number) => string, unit: (value: number) => string) => {
    const options = movements.flatMap(({ size, modes }) => {
      const value = measure(modes)
      return value === undefined ? [] : [{ size, value }]
    })
    const distinguish = movements.length > 1
      && (options.length !== movements.length || options.some(({ value }) => value !== options[0].value))
    return (distinguish ? options : options.slice(0, 1)).map(({ size, value }) =>
      <dd key={size} data-size-variant={distinguish || undefined}>
        {distinguish ? <span className="play-speed-variant">
          <strong>{format(value)}</strong><small>{beastSize(size, english)}</small>
        </span> : <strong>{format(value)}</strong>}
        <small>{unit(value)}</small>
      </dd>)
  }
  const adjusted = (base: number) => blocked ? 0 : Math.max(0, base + modifier)
  const distance = (feet: number) => formatDistance(feet, english, true)
  if (movements.every(({ modes }) => Object.keys(modes).length === 0)) {
    return <p className="quiet">{speed ? beastStatText(speed, english) : t('Velocidade não informada.', 'Speed not listed.')}</p>
  }
  const scene = values(({ walk }) => walk ? blocked ? 0 : walk * 3 : undefined, distance, () => t('por cena', 'per scene'))
  const shift = values(({ walk }) => walk ? adjusted(walk) / feetPerSquare : undefined,
    (miles) => formatTravelDistance(miles, english), () => t('por jornada', 'per shift'))
  return <dl className="speed-grid" data-extra-modes>
    {gmMovementModes.map((mode) => {
      const turns = values((modes) => modes[mode] === undefined ? undefined : adjusted(modes[mode]), distance,
        (pace) => t('por turno', 'per turn') + ' · ' + formatSquares(pace, english))
      return turns.length > 0 && <div key={mode} data-scale="turn">
        <dt><speedIcons.turn className="speed-icon" size={14} aria-hidden="true" />{labels[mode]}</dt>{turns}
      </div>
    })}
    {scene.length > 0 && <div data-scale="scene">
      <dt><speedIcons.scene className="speed-icon" size={14} aria-hidden="true" />{t('Exploração a pé', 'Crawl on foot')}</dt>{scene}
    </div>}
    {shift.length > 0 && <div data-scale="shift">
      <dt><speedIcons.shift className="speed-icon" size={14} aria-hidden="true" />{t('Viagem a pé', 'Travel on foot')}</dt>{shift}
    </div>}
  </dl>
}
