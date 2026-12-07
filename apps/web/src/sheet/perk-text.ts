import type { Requirement } from '@vagabond/rulebook/people'
import { spellById } from '@vagabond/domain/abilities'
import { skills, stats } from '@vagabond/domain/choices'
import type { Skill } from '@vagabond/domain/choices'
import { displayName, englishSkills, englishStats, translate } from './language'
import type { Language } from './language'

export function perkAcquisition(slot: string) {
  const advance = /^level-(\d+)(-fighter)?$/.exec(slot)
  const ancestral = /^(?:replace-)?ancestry(?:-|$)/.test(slot)
  const classPerk = !!advance?.[2] || /^(?:replace-)?class-/.test(slot)
  const group = ancestral ? 'ancestry' : classPerk ? 'class' : 'general'
  return { group, level: ancestral ? undefined : advance ? Number(advance[1]) : 1 } as const
}

export function perkSourceText(language: Language, origin?: string, level?: number) {
  if (level === undefined) return origin
  const t = translate(language)
  return origin ? `${origin} · ${t(`Nv. ${level}`, `Lv. ${level}`)}` : t(`Nível ${level}`, `Level ${level}`)
}

export function perkRequirementText(rule: Requirement, language: Language) {
  const t = translate(language)
  const or = t(' ou ', ' or ')
  if (rule.kind === 'stat') return `${t(stats[rule.stat], englishStats[rule.stat])} ${rule.min}+`
  if (rule.kind === 'training') {
    const names = rule.any.map((value) => {
      const id = value as Skill
      return t(skills[id]?.name ?? value, englishSkills[id] ?? value)
    })
    return `${t('Treino em', 'Trained in')} ${names.join(or)}`
  }
  if (rule.kind === 'spell') {
    if (!rule.any.length) return t('Conhecer um feitiço', 'Know any spell')
    const names = rule.any.map((id) => displayName(language, spellById.get(id) ?? { name: id }))
    return `${t('Feitiço', 'Spell')}: ${names.join(or)}`
  }
  if (rule.kind === 'object-spell') return t('Conhecer um feitiço que crie objetos', 'Know a spell that creates objects')
  return t('Escolher um atributo abaixo de 7', 'Choose a stat below 7')
}
