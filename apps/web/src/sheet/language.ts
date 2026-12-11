import { createContext, useContext } from 'react'
import { nameInLanguage } from '@vagabond/rulebook/editorial-names'
import type { Skill, Stat } from '@vagabond/rulebook/character-rules'
import { englishSkills, englishStats } from '@vagabond/rulebook/locale'

export type Language = 'pt' | 'en'
export const LanguageContext = createContext<Language>('pt')
export const useLanguage = () => useContext(LanguageContext)
const translations = { pt: (pt: string, _en: string) => pt, en: (_pt: string, en: string) => en }
export const translate = (language: Language) => translations[language]
export const useT = () => translate(useLanguage())
export const displayName = (language: Language, entry: Parameters<typeof nameInLanguage>[0]) => nameInLanguage(entry, language === 'en')

const skillStatOrder: readonly Stat[] = ['might', 'dexterity', 'presence', 'awareness', 'reason', 'luck']

export function localizedSkillList<T extends { id: Skill; name: string; stat: Stat }>(language: Language, list: readonly T[]) {
  const locale = language === 'en' ? 'en' : 'pt-BR'
  return list.map((skill) => ({ ...skill, name: language === 'en' ? englishSkills[skill.id] : skill.name }))
    .sort((a, b) => skillStatOrder.indexOf(a.stat) - skillStatOrder.indexOf(b.stat) || a.name.localeCompare(b.name, locale))
}

export { englishSkills, englishStats }
export { englishElements, englishTypes } from '@vagabond/rulebook/locale'
