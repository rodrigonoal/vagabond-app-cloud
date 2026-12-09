import { expect, it } from 'vitest'
import { ancestries, classes } from '@vagabond/rulebook/people'
import { ancestryHelp, classHelp, describeAncestry, summarizeAncestry } from '@vagabond/rulebook/people-help'

// Playing panels, pp. 29–63. Filled and empty complexity glyphs recorded from the PDF.
const reference = [
  ['alchemist', 29, '★★★★☆'],
  ['barbarian', 31, '★★☆☆☆'],
  ['bard', 33, '★★☆☆☆'],
  ['dancer', 35, '★★☆☆☆'],
  ['druid', 37, '★★★☆☆'],
  ['fighter', 39, '★☆☆☆☆'],
  ['gunslinger', 41, '★★★☆☆'],
  ['hunter', 43, '★★☆☆☆'],
  ['luminary', 45, '★★★☆☆'],
  ['magus', 47, '★★★★☆'],
  ['merchant', 49, '★★★☆☆'],
  ['pugilist', 51, '★★☆☆☆'],
  ['revelator', 53, '★★★☆☆'],
  ['rogue', 55, '★★☆☆☆'],
  ['sorcerer', 57, '★★★☆☆'],
  ['vanguard', 59, '★★★☆☆'],
  ['witch', 61, '★★★☆☆'],
  ['wizard', 63, '★★★☆☆'],
] as const

it('todas as ancestralidades e classes têm uma frase de ajuda em cada idioma', () => {
  expect(Object.keys(ancestryHelp).sort()).toEqual(ancestries.map(({ id }) => id).sort())
  expect(Object.keys(classHelp).sort()).toEqual(classes.map(({ id }) => id).sort())
  for (const { pt, en, page } of [...Object.values(ancestryHelp), ...Object.values(classHelp)]) {
    expect(pt).toMatch(/^[^.!?]+\.$/)
    expect(en).toMatch(/^[^.!?]+\.$/)
    if (page !== 0) expect(page).toBeGreaterThanOrEqual(23)
  }
})

it('reserva a descrição completa para a referência de todas as ancestralidades', () => {
  for (const english of [false, true]) {
    const originals = ancestries.filter(({ page }) => page > 0).map(({ id }) => summarizeAncestry(id, undefined, english).length)
    for (const entry of ancestries) {
      const summary = summarizeAncestry(entry.id, undefined, english)
      const description = describeAncestry(entry, english)
      expect(description).toBe(entry.description?.[english ? 'en' : 'pt'])
      expect(description.length, entry.id).toBeGreaterThan(summary.length)
      if (entry.spellbookPreview) {
        expect(summary.length, entry.id).toBeGreaterThanOrEqual(Math.min(...originals))
        expect(summary.length, entry.id).toBeLessThanOrEqual(Math.max(...originals))
      }
    }
  }
})

it.each(reference)('complexidade de %s corresponde à edição Alpha 4', (id, page, glyphs) => {
  expect(classHelp[id]).toMatchObject({ page, complexity: [...glyphs].filter((glyph) => glyph === '★').length })
})
