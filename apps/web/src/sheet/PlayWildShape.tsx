import { useId, useState } from 'react'
import Button from '@mui/material/Button'
import { PawPrint } from 'lucide-react'
import { planConcentration } from '@vagabond/domain/concentration'
import { druidFormsAt } from '@vagabond/domain/player-creatures'
import { modifierTotal, trackConcentration } from '@vagabond/domain/sheet-tracking'
import type { SheetTracking } from '@vagabond/domain/sheet-tracking'
import { feetPerSquare, formatDistance, formatSquares, formatTravelDistance } from '@vagabond/domain/distance'
import { gmCreatureSpeeds, gmMovementModes } from '@vagabond/domain/gm-speed'
import { beastRuleText, beastSize, beastStatText } from './BeastReference'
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

const polymorph = 'polymorph'

export function PlayWildShape({ sheet, state, change, shape }: SheetProps & { shape?: CreatureProfile }) {
  const t = useT()
  const language = useLanguage()
  const beastMarkers = useBeastMarkers()
  const field = useId()
  const [pending, setPending] = useState<string>()
  if (!sheet.features.some(({ id }) => id === 'feral-shift') || !sheet.spells.some(({ entry }) => entry.id === polymorph)) return null

  const tracking = state.tracking
  const active = tracking?.concentration ?? []
  const berserk = tracking?.conditions?.some(({ id }) => id === 'berserk')
  const forms = druidFormsAt(sheet.level)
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
    if (!plan.next || berserk) return
    change({ tracking: { ...trackConcentration(tracking, plan.next), wildShape: id } })
    setPending(undefined)
  }
  const revert = () => {
    change({ tracking: trackConcentration(tracking, active.filter((id) => id !== polymorph)) })
    setPending(undefined)
  }

  return <Section id="forma-selvagem-jogo" title={t('Forma Selvagem', 'Wild Shape')}>
    <SelectField id={field} label={label} labelContent={<span className="sr-only">{label}</span>}
      value={shape?.id ?? ''} options={options} catalog
      blank={shape ? t('Forma original', 'Original form') : t('Escolha uma fera', 'Choose a Beast')}
      disabled={!shape && (berserk || !plan.next)}
      onChange={(id) => {
        if (!id && shape) return revert()
        if (berserk || !plan.next || !forms.some((form) => form.id === id)) return
        if (plan.replaces) setPending(id)
        else record(id)
      }} />
    {berserk && <span className="sr-only" role="status">{t('Em Fúria, você não pode concentrar.', 'You cannot Focus while Berserk.')}</span>}
    {choice && <PlayDialog title={t('Assumir forma', 'Assume form')} open onClose={() => setPending(undefined)} footer={
      <Button variant="contained" disabled={berserk || !plan.next} onClick={() => record(choice.id)}>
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
  const savagery = Math.floor(sheet.level / 4)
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
    {casting && <p className="quiet">{t('Teste para ações da fera', 'Beast Action Check')} · {language === 'en' ? englishSkills[casting.id] : casting.name} <strong>{casting.difficulty ?? '—'}</strong></p>}
    {savagery > 0 && <p className="quiet">{t(
      `Selvageria: ataques da fera contam como ataques de Relíquia e causam +${savagery} de dano.`,
      `Savagery: Beast attacks count as Relic attacks and deal +${savagery} damage.`,
    )}</p>}
    {entries.length > 0 ? <ul className="play-attacks" aria-label={t('Ações da fera', 'Beast Actions')}>
      {entries.map(({ name, text }) => {
        const [title, qualifier] = name.split(/\s+\[([^\]]+)\]$/, 2)
        return <li key={name}>
          <div className="play-attack-profile"><h3><MechanicalText text={titleCase(title)} /></h3></div>
          {(qualifier || text) && <p><MechanicalText text={[qualifier, text].filter(Boolean).join(' · ')} /></p>}
        </li>
      })}
    </ul> : <p className="quiet">{t('Nenhuma ação especial listada para esta forma.', 'No special actions listed for this form.')}</p>}
  </div>
}

export function PlayBeastSpeeds({ shape, tracking }: { shape: CreatureProfile; tracking?: SheetTracking }) {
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
            const adjusted = Math.max(0, base + modifier)
            return [<div key={mode}><dt>{labels[mode]}</dt>
              <dd><strong>{formatDistance(adjusted, english, true)}</strong><small>{t('por turno', 'per turn')} · {formatSquares(adjusted, english)}</small></dd>
            </div>]
          })}
          {landSpeed !== undefined && landSpeed > 0 && <>
            <div><dt>{t('Exploração a pé', 'Crawl on foot')}</dt>
              <dd><strong>{formatDistance(landSpeed * 3, english, true)}</strong><small>{t('por cena', 'per scene')}</small></dd></div>
            <div><dt>{t('Viagem a pé', 'Travel on foot')}</dt>
              <dd><strong>{formatTravelDistance(Math.max(0, landSpeed + modifier) / feetPerSquare, english)}</strong><small>{t('por jornada', 'per shift')}</small></dd></div>
          </>}
        </dl>
        {Object.keys(modes).length === 0 && <p className="quiet">{speed ? beastStatText(speed, english) : t('Velocidade não informada.', 'Speed not listed.')}</p>}
      </div>
    })}
  </>
}
