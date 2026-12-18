import { useState } from 'react'
import { ListChecks } from 'lucide-react'
import { gmHeroCombat } from '@vagabond/domain/gm-hero-combat'
import { gmCreatureSpeeds } from '@vagabond/domain/gm-speed'
import { gmDruidProfile, gmFormHero } from '@vagabond/domain/gm-druid'
import type { GmHero, GmDruidForm } from '@vagabond/domain/gm-table'
import { SelectField } from './controls'
import { sheetConditionEffects, modifierTotal } from '@vagabond/domain/sheet-tracking'
import { trackedStatistics } from '@vagabond/domain/tracked-statistics'
import { turnReference, type TurnFacts } from '@vagabond/domain/turn-reference'
import type { CreatureProfile } from '@vagabond/rulebook/creature-profiles'
import type { SheetProps } from './PeopleSheet'
import { PlayDialog } from './PlayDialog'
import { displayName, useLanguage, useT } from './language'

export function PlayTurn({ sheet, state, shape }: Pick<SheetProps, 'state' | 'sheet'> & { shape?: CreatureProfile }) {
  const language = useLanguage()
  return (
    <TurnButton
      key={JSON.stringify([state.name, state.ancestry, state.heroClass])}
      facts={() => {
        const { tracking } = state
        const conditions = [...sheetConditionEffects(sheet, tracking, shape).active]
        const profile = shape && gmCreatureSpeeds(shape.stats.Speed ?? '')
        const stats = trackedStatistics(sheet, tracking)
        const base = profile?.walk ?? Object.values(profile ?? {})[0]
        const speed = base != null ? Math.max(0, base + modifierTotal(tracking, 'speed')) : (stats.speed ?? undefined)
        return {
          combat: gmHeroCombat(sheet, tracking),
          conditions,
          level: sheet.level,
          speed,
          form: shape && displayName(language, shape),
        }
      }}
    />
  )
}

export function GmTurn({
  hero,
  form,
  speed,
  spent,
}: {
  hero: GmHero
  form?: GmDruidForm
  speed?: number
  spent?: number
}) {
  const language = useLanguage()
  return (
    <TurnButton
      key={hero.id}
      name={hero.name}
      facts={() => {
        const { combat, conditions, level } = gmFormHero(hero, form)
        const shape = gmDruidProfile(form)?.profile
        return {
          combat,
          conditions,
          level,
          speed,
          spent,
          form: shape && displayName(language, shape),
        }
      }}
    />
  )
}

function TurnButton({ name, facts }: { name?: string; facts: () => TurnFacts }) {
  const t = useT()
  const [open, setOpen] = useState(false)
  const title = t('Meu turno', 'My turn')
  const english = useLanguage() === 'en'
  const [picked, setPicked] = useState({ move: '', action: '' })
  const choices = open && turnReference(facts(), english)
  return (
    <>
      <button
        type="button"
        className={(name != null ? 'gm-button' : 'play-calculator-button') + ' turn-reference-button'}
        aria-haspopup="dialog"
        onClick={() => setOpen(true)}
      >
        <ListChecks size={16} aria-hidden />
        {title}
      </button>
      {choices && (
        <PlayDialog
          title={name ? title + ' · ' + name : title}
          open
          onClose={() => setOpen(false)}
          className="turn-reference"
        >
          {(['move', 'action'] as const).map((slot) => {
            const options = choices[slot]
            return (
              <SelectField
                key={slot}
                id={'turn-' + slot}
                label={slot === 'move' ? t('Movimento', 'Move') : t('Ação', 'Action')}
                value={options.some((option) => option.id === picked[slot]) ? picked[slot] : ''}
                blank={options.length ? t('Escolher', 'Choose') : t('Indisponível', 'Unavailable')}
                disabled={!options.length}
                searchable={false}
                options={options.map(({ id, name, value }) => ({ id, name: value ? name + ' · ' + value : name }))}
                onChange={(id) => setPicked((current) => ({ ...current, [slot]: id }))}
              />
            )
          })}
        </PlayDialog>
      )}
    </>
  )
}
