import type { Portrait } from '@vagabond/domain/sprite'
import data from './benchmarks.json'
import type { HeadSource } from './draw'
import type { Performance } from './overlay'
import { bookBinding } from './library'

export const harpy = data.harpy as HeadSource[]
export const examples = data.examples.map(({ base, digest }) => {
  const binding = bookBinding(base.name)
  if (!binding) throw Error('Missing spellbook binding for ' + base.name)
  return { base: base as Performance & typeof base, binding, digest }
})
export function appearance({ base }: typeof examples[number]): Portrait {
  return {
    ancestry: base.ancestry, gender: base.gender, appearance: { outfit: base.outfit },
    left: 'focus', right: base.rightProp ?? undefined, both: false,
  } as Portrait
}
