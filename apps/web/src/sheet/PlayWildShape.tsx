import { useId, useState } from 'react'
import Button from '@mui/material/Button'
import { PawPrint } from 'lucide-react'
import { isPreparationDelivery, planConcentration } from '@vagabond/domain/concentration'
import { polymorphFormsAt } from '@vagabond/domain/player-creatures'
import { modifierTotal, sheetConditionEffects, trackConcentration } from '@vagabond/domain/sheet-tracking'
import type { SheetTracking } from '@vagabond/domain/sheet-tracking'
import { feetPerSquare, formatDistance, formatSquares, formatTravelDistance } from '@vagabond/domain/distance'
import { gmCreatureSpeeds, gmMovementModes } from '@vagabond/domain/gm-speed'
import { beastRuleText, beastSize, beastStatText } from './beast-display'
import { useBeastMarkers } from './BeastIndicators'
import type { CreatureProfile } from '@vagabond/rulebook/creature-profiles'
import { creatureActions } from '@vagabond/rulebook/creature-actions'
import type { Character } from '@vagabond/domain/character'
import { titleCase } from '@vagabond/rulebook/editorial-names'
import { MechanicalText } from './MechanicalText'
import { Section, SelectField } from './controls'
import { displayName, englishSkills, useLanguage, useT } from './language'
import type { SheetProps } from './PeopleSheet'
import { PlayDialog } from './PlayDialog'
import { RuleMarkers } from './RuleMarker'
import { archetypeIcons } from './ClassIndicators'
import { RollTrigger } from './RollTrigger'
import { openQuickDice } from './QuickDiceRoller'
import { attackDicePool } from '@vagabond/domain/quick-roll'
import { speedIcons } from './speed-icons'

const polymorph = 'polymorph'

export function PlayWildShape({ sheet, state, change, shape }: SheetProps & { shape?: CreatureProfile }) {
  const t = useT()
  const language = useLanguage()
  const beastMarkers = useBeastMarkers()
  const field = useId()
  const [pending, setPending] = useState<string>()
  if (!sheet.spells.some(({ entry }) => entry.id === polymorph)) return null
  const druid = sheet.features.some(({ id }) => id === 'feral-shift')

  const tracking = state.tracking
  const active = tracking?.concentration ?? []
  const blocker = sheetConditionEffects(sheet, tracking, shape).focusBlocker
  const forms = polymorphFormsAt(sheet.level, druid)
  const options = forms.map((profile) => {
    const markers = beastMarkers(profile.beast ?? profile)
    return {
      id: profile.id, name: displayName(language, profile), hint: `${profile.hd} ${t('DV', 'HD')}`,
      indicators: <RuleMarkers markers={markers.length ? markers : [{ icon: PawPrint, tone: 'exploration', label: t('Fera', 'Beast') }]}
        tooltips={false} />,
    }
  }).sort((a, b) => a.name.localeCompare(b.name, language))
  const choice = forms.find(({ id }) => id === pending)
  const plan = planConcentration(sheet, active, polymorph)
  const label = t('Forma da fera', 'Beast form')
  const record = (id: string) => {
    if (!plan.next || blocker) return
    const prior = isPreparationDelivery(tracking?.concentrationDeliveries?.[polymorph])
      ? trackConcentration(tracking, active.filter((entry) => entry !== polymorph)) : tracking
    change({ tracking: { ...trackConcentration(prior, plan.next), wildShape: id } })
    setPending(undefined)
  }
  const revert = () => {
    change({ tracking: trackConcentration(tracking, active.filter((id) => id !== polymorph)) })
    setPending(undefined)
  }

  return <Section id="forma-selvagem-jogo" title={druid ? t('Forma Selvagem', 'Wild Shape') : t('Metamorfose', 'Polymorph')}
    icon={<PawPrint size={20} aria-hidden="true" />} active={!!shape}>
    <SelectField id={field} label={label} labelContent={<span className="sr-only">{label}</span>}
      value={shape?.id ?? ''} options={options} catalog
      blank={shape ? t('Forma original', 'Original form') : t('Escolha uma fera', 'Choose a Beast')}
      disabled={!shape && (!!blocker || !plan.next)}
      onChange={(id) => {
        if (!id && shape) return revert()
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

export function PlayBeastRules({ shape, kind, sheet }: {
  shape: CreatureProfile; kind: 'actions' | 'abilities'; sheet: Character
}) {
  const t = useT()
  const language = useLanguage()
  const entries = shape.beast ? shape.beast[kind].map((entry) => beastRuleText(entry[language]))
    : (creatureActions[shape.id]?.[kind] ?? []).map((entry) => entry[language])
  const casting = kind === 'actions' && sheet.skillList.find(({ id }) => id === sheet.heroClass?.casting?.skill)
  const savagery = sheet.features.some(({ id }) => id === 'feral-shift') ? Math.floor(sheet.level / 4) : 0
  if (kind === 'abilities' && !entries.length) return null
  if (kind === 'abilities') return <div className="play-beast-rules">
    <h3>{t('Habilidades da fera', 'Beast Abilities')}</h3>
    <dl className="reference-abilities">
      {entries.map(({ name, text }) => <div key={name}>
        <dt><MechanicalText text={titleCase(name)} /></dt>
        <dd><MechanicalText text={text} /></dd>
      </div>)}
    </dl>
  </div>
  return <div className="play-beast-rules">
    {savagery > 0 && <p className="quiet">{t(
      `Selvageria: ataques da fera contam como ataques de Relíquia e causam +${savagery} de dano.`,
      `Savagery: Beast attacks count as Relic attacks and deal +${savagery} damage.`,
    )}</p>}
    {entries.length > 0 ? <ul className="play-attacks" aria-label={t('Ações da fera', 'Beast Actions')}>
      {entries.map(({ name, text }) => {
        const [title, qualifier] = name.split(/\s+\[([^\]]+)\]$/, 2)
        const rule = [qualifier, text].filter(Boolean).join(' · ')
        const simpleAttack = /^(Ataque corpo a corpo|Melee Attack|Ataque à distância|Ranged Attack) · (\d+(?: \(\d*d\d+!?\))?)\.?$/i.exec(rule)
        const ranged = /^(Ataque à distância|Ranged Attack)\b/i.test(rule)
        const attack = ranged || /^(Ataque corpo a corpo|Melee Attack)\b/i.test(rule)
        const rollTitle = attack && t(`Abrir ${titleCase(title)} no rolador de dados`, `Open ${titleCase(title)} in the dice roller`)
        const rollBeast = () => openQuickDice(attackDicePool(simpleAttack?.[2] ?? rule))
        return <li key={name}>
          <h3><RollTrigger roll={rollTitle} onRoll={rollBeast}>
            <span className="marked-title play-attack-title">
              {attack && <span aria-hidden="true"><RuleMarkers full tooltips={false} markers={[ranged
                ? { icon: archetypeIcons.ranged, tone: 'ranged', label: t('À distância', 'Ranged') }
                : { icon: PawPrint, tone: 'exploration', label: t('Ataque da fera', 'Beast attack') }]} /></span>}
              <span><MechanicalText interactive={!attack} text={titleCase(title)} /></span>
            </span>
          </RollTrigger></h3>
          {simpleAttack && <strong className="play-attack-damage"><RollTrigger secondary roll={rollTitle} onRoll={rollBeast}>
            {simpleAttack[2]}</RollTrigger></strong>}
          {casting && <div className="play-attack-checks" aria-label={t('Teste para Ações da fera', 'Beast Action Check')}>
            <RollTrigger secondary roll={rollTitle} onRoll={rollBeast}>
              {language === 'en' ? englishSkills[casting.id] : casting.name} <strong>{casting.difficulty ?? '—'}</strong>
            </RollTrigger>
          </div>}
          {rule && <p className={simpleAttack ? 'play-attack-tags' : 'play-beast-action-text'}>
            <MechanicalText text={simpleAttack?.[1] ?? rule} />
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
  return <>
    {variants.map((size, index) => {
      const modes = gmCreatureSpeeds(speed ?? '', index)
      const landSpeed = modes.walk
      return <div key={size} className="play-beast-movement">
        <p className="quiet">{t('Tamanho', 'Size')} · {beastSize(size, english)}</p>
        <dl className="speed-grid">
          {gmMovementModes.flatMap((mode) => {
            const base = modes[mode]
            if (base === undefined) return []
            const adjusted = blocked ? 0 : Math.max(0, base + modifier)
            return [<div key={mode} data-scale="turn"><dt><speedIcons.turn className="speed-icon" size={14} aria-hidden="true" />{labels[mode]}</dt>
              <dd><strong>{formatDistance(adjusted, english, true)}</strong><small>{t('por turno', 'per turn')} · {formatSquares(adjusted, english)}</small></dd>
            </div>]
          })}
          {landSpeed !== undefined && landSpeed > 0 && <>
            <div data-scale="scene"><dt><speedIcons.scene className="speed-icon" size={14} aria-hidden="true" />{t('Exploração a pé', 'Crawl on foot')}</dt>
              <dd><strong>{formatDistance(blocked ? 0 : landSpeed * 3, english, true)}</strong><small>{t('por cena', 'per scene')}</small></dd></div>
            <div data-scale="shift"><dt><speedIcons.shift className="speed-icon" size={14} aria-hidden="true" />{t('Viagem a pé', 'Travel on foot')}</dt>
              <dd><strong>{formatTravelDistance(blocked ? 0 : Math.max(0, landSpeed + modifier) / feetPerSquare, english)}</strong><small>{t('por jornada', 'per shift')}</small></dd></div>
          </>}
        </dl>
        {Object.keys(modes).length === 0 && <p className="quiet">{speed ? beastStatText(speed, english) : t('Velocidade não informada.', 'Speed not listed.')}</p>}
      </div>
    })}
  </>
}
