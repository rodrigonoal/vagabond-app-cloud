// Each mounted editor remembers the exact record it read. Compare again
// immediately before writing, including after asynchronous image migration.
export function localRecord(key: string) {
  let expected: string | null | undefined
  let conflict = false
  return {
    get conflict() { return conflict },
    read() {
      expected = localStorage.getItem(key)
      conflict = false
      return expected
    },
    write(next: string | null) {
      const current = localStorage.getItem(key)
      if (current !== next) {
        if (current !== expected) {
          conflict = true
          throw new Error('Local record changed in another window')
        }
        if (next === null) localStorage.removeItem(key)
        else localStorage.setItem(key, next)
      }
      expected = next
      conflict = false
    },
  }
}
