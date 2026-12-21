import type { Portrait } from '@vagabond/domain/sprite'
import data from './benchmarks.json'
import type { HeadSource } from './draw'
import { equipBook, type Performance } from './overlay'
import { bookBinding, bookWardrobe } from './library'
import book from './spellbooks.json'

export const harpy = data.harpy as HeadSource[]
export const examples = data.examples.map(({ base, digest, archived }) => {
  const binding = archived ?? bookBinding(base.name)
  if (!binding) throw Error('Missing spellbook binding for ' + base.name)
  return { base: base as Performance & typeof base, binding, digest, archived: !!archived }
})

const wear = bookWardrobe()
// Keep the superseded drawing testable without registering a second weapon.
export function performanceFor(sample: typeof examples[number]) {
  if (sample.archived) return equipBook(sample.base, sample.binding, book.plates)
  return wear(sample.base)!
}

export function appearance({ base }: typeof examples[number]): Portrait {
  return {
    ancestry: base.ancestry, gender: base.gender, appearance: { outfit: base.outfit },
    left: 'focus', right: base.rightProp ?? undefined, both: false,
  } as Portrait
}
