// Match the reviewed plate alphabet in miniature.ts. Only a dot is blank.
export const alphabet = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz!@#%^&*~[]+'
export function inspect(cells) {
  const issues = []
  cells.forEach((cell, slot) => {
    const rows = cell.split('\n'),
      width = rows[0].length
    if (!width || rows.some((row) => row.length !== width)) throw Error('Empty or ragged plate ' + slot)
    const invalid = {}
    for (const c of cell)
      if (c !== '.' && c !== '\n' && !alphabet.includes(c)) invalid[c] = (invalid[c] ?? 0) + 1
    if (Object.keys(invalid).length) issues.push({ slot, invalid })
  })
  return issues
}
export function check(cells) {
  const issues = inspect(cells)
  if (issues.length) throw Error('Invalid source indices before decoding: ' + JSON.stringify(issues))
}
