import { BowArrow, FlaskRound, HandFist, Sparkles, Sword } from 'lucide-react'
import type { HeroClass } from '@vagabond/rulebook/people'
import { classHelp } from '@vagabond/rulebook/people-help'
import { useLanguage, useT } from './language'
import { classIdentityMarker, Dagger } from './identity-icons'
import { nightRpgPreview } from './night-rpg-preview'
import { RuleMarkers } from './RuleMarker'
import type { RuleMarker } from './RuleMarker'
import { HelperText } from './HelperText'


export const archetypeIcons = { melee: Sword, finesse: Dagger, ranged: BowArrow, brawl: HandFist, magic: Sparkles, craft: FlaskRound }

export function useClassMarkers() {
  const t = useT()
  const language = useLanguage()
  return (entry: HeroClass) => {
    const { casting, trainings } = entry
    const identity = nightRpgPreview && classIdentityMarker(entry, language)
    const markers: RuleMarker[] = identity ? [identity] : []
    if (trainings.includes('melee')) markers.push({ icon: archetypeIcons.melee, tone: 'melee', label: t('Treino em Armas Brancas', 'Melee training') })
    if (trainings.includes('finesse')) markers.push({ icon: archetypeIcons.finesse, tone: 'finesse', label: t('Treino em Acuidade', 'Finesse training') })
    if (trainings.includes('ranged')) markers.push({ icon: archetypeIcons.ranged, tone: 'ranged', label: t('Treino em Pontaria', 'Ranged training') })
    if (trainings.includes('brawl')) markers.push({ icon: archetypeIcons.brawl, tone: 'brawl', label: t('Treino em Briga', 'Brawl training') })
    if (casting) markers.push({ icon: archetypeIcons.magic, tone: 'magic', label: t('Conjurador', 'Spellcaster') })
    if (trainings.includes('craft')) markers.push({ icon: archetypeIcons.craft, tone: 'craft', label: t('Treino em Ofício', 'Craft training') })
    return markers
  }
}

export function Complexity({ value }: { value: number }) {
  const t = useT()
  const label = t(`Dificuldade de jogar · ${value} de 5`, `Class difficulty · ${value} of 5`)
  return <HelperText text={t('Dificuldade de jogar', 'Class difficulty')} toggle><span className="class-difficulty" role="img" aria-label={label} tabIndex={0}>
    <span className="complexity-scale" aria-hidden="true">
      {[1, 2, 3, 4, 5].map((step) => <span key={step} data-filled={step <= value} />)}
    </span>
  </span></HelperText>
}

export function ClassIndicators({ entry }: { entry: HeroClass }) {
  const markersFor = useClassMarkers()
  return <span className="class-indicators">
    <RuleMarkers markers={markersFor(entry)} />
    <Complexity value={classHelp[entry.id].complexity} />
  </span>
}
