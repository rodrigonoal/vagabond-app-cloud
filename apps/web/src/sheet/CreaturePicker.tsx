import { useId } from 'react'
import { Dices, PawPrint } from 'lucide-react'
import { creatureActions } from '@vagabond/rulebook/creature-actions'
import { creatureDescriptions } from '@vagabond/rulebook/creature-descriptions'
import type { CreatureProfile } from '@vagabond/rulebook/creature-profiles'
import { useBeastMarkers } from './BeastIndicators'
import { beastSize, beastStatText } from './beast-display'
import { CatalogChooser } from './CatalogChooser'
import { CreatureMeasures, CreatureReference, creatureType } from './CreatureReference'
import type { BestiaryUse } from './CreatureReference'
import { creatureTypeMarker } from './identity-icons'
import { displayName, useLanguage, useT } from './language'

export function CreaturePicker({ label, prompt, showLabel, profiles, use, value, disabled, onChange, resetOnChoose, inline }: {
  label: string; prompt?: string; showLabel?: boolean; profiles: readonly CreatureProfile[]
  use?: BestiaryUse; value: string; disabled?: boolean; resetOnChoose?: boolean; inline?: boolean; onChange: (id: string) => void
}) {
  const id = useId()
  const t = useT()
  const language = useLanguage()
  const english = language === 'en'
  const beastMarkers = useBeastMarkers()
  return <CatalogChooser id={id} label={label} prompt={prompt} showLabel={showLabel} kind="bestiary" value={value}
    disabled={disabled} inline={inline} resetOnChoose={resetOnChoose} onChange={onChange} choices={profiles.map((profile) => {
      const type = creatureType(profile.type, english)
      const size = beastSize(profile.size, english)
      const hitDice = t(profile.hd + ' DV', profile.hd + ' HD')
      const traits = beastMarkers(profile.beast ?? profile).map((marker) => ({ ...marker, label: marker.label.split(' · ', 1)[0] }))
      const identity = creatureTypeMarker(profile.type, type) ?? { icon: PawPrint, tone: 'creature-type', label: type, lead: true as const }
      const overview = creatureDescriptions[profile.beast?.id ?? profile.id]?.[language]
      const rules = creatureActions[profile.id]
      return {
        id: profile.id, name: displayName(language, profile),
        preview: overview || profile.beast?.description[language] || [type, size].join(' · '),
        metadata: <CreatureMeasures hd={profile.hd} extra={[type, size].join(' · ')} />,
        markers: [identity, { icon: Dices, tone: 'hit-dice', label: hitDice }, ...traits],
        keywords: [profile.name, profile.original, type, size,
          ...Object.values(profile.stats).map((fact) => beastStatText(fact, english)),
          ...(rules?.actions ?? []).flatMap((rule) => [rule[language].name, rule[language].text]),
          ...(rules?.abilities ?? []).flatMap((rule) => [rule[language].name, rule[language].text]),
          ...(profile.beast?.actions ?? []).map((rule) => rule[language]),
          ...(profile.beast?.abilities ?? []).map((rule) => rule[language]),
        ],
        rules: <CreatureReference profile={profile} use={use} />,
      }
    })} />
}
