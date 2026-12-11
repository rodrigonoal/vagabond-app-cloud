import { elements } from './character-rules'
import { englishElements } from './locale'
import type { Feature } from './people'
import { englishPeopleText } from './people-en'

export type DraconicElement = keyof typeof elements
export const draconicElements = Object.keys(elements) as DraconicElement[]

export const elementName = (element: DraconicElement, english: boolean) =>
  (english ? englishElements : elements)[element]

export const draconicName = (name: string, element: DraconicElement | '', english: boolean) =>
  element ? `${name} (${elementName(element, english)})` : name

export function traitText(entry: Feature, element: DraconicElement | '', english: boolean) {
  const text = english ? entry.englishText ?? englishPeopleText[`${entry.page}:${entry.original}`] ?? entry.text : entry.text
  if (!element) return text
  const damage = elementName(element, english).toLocaleLowerCase(english ? 'en' : 'pt-BR')
  if (entry.id === 'draconic-resilience') return english ? `You take half damage from ${damage}, rounded down.` : `Você sofre metade do dano de ${damage}, arredondada para baixo.`
  return text
}
