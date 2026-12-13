import { Star } from 'lucide-react'
import type { Skill, Stat } from '@vagabond/domain/choices'
import { englishSkillDescriptions } from '@vagabond/rulebook/locale'
import { HelperText } from './HelperText'
import { MechanicalText } from './MechanicalText'
import { translate, useLanguage, useT } from './language'
import type { Language } from './language'

export const ruleHintHoverDelay = 400

const abbreviations = {
  pt: { might: 'FOR', dexterity: 'DEX', awareness: 'PER', reason: 'RAZ', presence: 'CHA', luck: 'SOR' },
  en: { might: 'MGT', dexterity: 'DEX', awareness: 'AWR', reason: 'RSN', presence: 'PRE', luck: 'LCK' },
}

export function skillAttributeTag(stat: Stat, language: keyof typeof abbreviations) {
  return `[${abbreviations[language][stat]}]`
}

export function SkillLabel({ name, stat, trained, emphasized = false, showTraining = true }: {
  name: string; stat: Stat; trained: boolean; emphasized?: boolean; showTraining?: boolean
}) {
  const language = useLanguage()
  const t = useT()
  return <span className="sheet-skill-label">
    {showTraining && <span className="sheet-skill-star" aria-hidden="true">{trained && <Star size={12} fill="currentColor" />}</span>}
    <small>{skillAttributeTag(stat, language)}</small>{' '}
    {emphasized ? <strong>{name}</strong> : <span>{name}</span>}
    {showTraining && trained && <span className="sr-only"> {t('Treinada', 'Trained')}</span>}
  </span>
}

export function skillHelpText(language: Language, id: Skill, text: string) {
  const t = translate(language)
  if (id === 'finesse') return t('Atacar com armas de Acuidade e utilizar o escudo comum. Também serve para furtar itens de até 1 espaço e abrir fechaduras.',
    'Attack with finesse weapons and use a standard shield. Also used to pick locks or pickpocket items of 1 slot or less.')
  if (id === 'melee') return t('Atacar com armas brancas e usar escudos.', 'Attack with melee weapons and use shields.')
  return language === 'en' ? englishSkillDescriptions[id] : text
}

const attributeEffects = {
  might: ['Determina os PV ganhos por nível, a capacidade de carga e a dificuldade de Fortitude. Indica se você pode usar uma armadura sem ficar Contido.',
    'Sets HP gained per level, carrying capacity, and Endure difficulty. Determines whether you can wear armor without becoming Restrained.'],
  dexterity: ['Determina a velocidade base e, junto com Percepção, a dificuldade de Reflexo.',
    'Sets base Speed and, with Awareness, Reflex difficulty.'],
  awareness: ['Junto com Destreza, determina a dificuldade de Reflexo.',
    'Helps determine Reflex difficulty alongside Dexterity.'],
  reason: ['Concede treinamentos adicionais iguais à metade da Razão, arredondada para cima. Junto com Carisma, determina a dificuldade de Vontade.',
    'Grants extra trainings equal to half your Reason, rounded up. With Presence, determines Will difficulty.'],
  presence: ['Junto com Razão, determina a dificuldade de Vontade. Ao negociar o fim de um combate com sucesso em Influência, some seu Carisma à reação.',
    'Helps determine Will difficulty alongside Reason. When you succeed on an Influence Check to end a fight, add your Presence to the reaction roll.'],
  luck: ['Determina sua reserva de pontos de Sorte. Gaste um ponto para ganhar Vantagem ou rolar de novo um dado de um teste ainda não resolvido.',
    'Sets your Luck pool. Spend one Luck to gain Favor or reroll a die from an unresolved Check.'],
} as const satisfies Record<Stat, readonly [string, string]>

export function AttributeHint({ stat, name, detail }: { stat: Stat; name: string; detail?: React.ReactNode }) {
  const t = useT()
  const [pt, en] = attributeEffects[stat]
  return <HelperText text={<><MechanicalText interactive={false} text={t(pt, en)} />{detail}</>} interactive={false} hoverDelay={ruleHintHoverDelay}>
    <span className="attribute-hint" tabIndex={0}>{name}</span>
  </HelperText>
}
