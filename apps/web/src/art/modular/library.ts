import book from './spellbooks.json'
import { equipBook, type Binding, type Performance } from './overlay'

// Explicit matches only. Two outfits with similar names may have different
// hand positions. An unknown source stays unavailable for visual review.
const registrations = new Map<string, Binding>()
for (const binding of book.bindings) {
  if (registrations.has(binding.base)) throw Error('Duplicate spellbook source ' + binding.base)
  registrations.set(binding.base, binding)
}
export const bookBinding = (base: string) => registrations.get(base)

// Each actor owns at most one composed performance. Passing no source or
// an unsupported outfit releases the previous result. A new source object
// always recomposes, even if an artist reuses a name after revising a pose.
export function bookWardrobe() {
  let selected: Performance | undefined
  let current: Performance | undefined
  return (base?: Performance) => {
    if (selected !== base) {
      const binding = base && bookBinding(base.name)
      current = base && binding ? equipBook(base, binding, book.plates) : undefined
      selected = base
    }
    return current
  }
}
