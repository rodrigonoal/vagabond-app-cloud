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
    write(next: string | null, backupKey?: string) {
      const current = localStorage.getItem(key)
      if (current !== next) {
        if (current !== expected) {
          conflict = true
          throw new Error('Local record changed in another window')
        }
        // Only rotate an already decoded record. A full store must not prevent
        // replacing an existing save with another record of the same size.
        if (backupKey && current && next) {
          try { localStorage.setItem(backupKey, current) } catch { /* primary still takes priority */ }
        }
        if (next === null) localStorage.removeItem(key)
        else {
          try { localStorage.setItem(key, next) }
          catch (error) {
            if (!backupKey || localStorage.getItem(key) !== current) throw error
            localStorage.removeItem(backupKey)
            localStorage.setItem(key, next)
          }
        }
      }
      expected = next
      conflict = false
    },
  }
}
