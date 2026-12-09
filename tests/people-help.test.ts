import { expect, it } from 'vitest'
import { ancestries, classes } from '@vagabond/rulebook/people'
import { characterName, currentAncestryName } from '@vagabond/rulebook/character-names'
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

it('ordena os nomes em português e preserva as variantes, os tipos e os identificadores', () => {
  const names = ancestries.map(({ name }) => name)
  expect(names).toEqual(names.toSorted((a, b) => a.localeCompare(b, 'pt-BR')))
  const variants = {
    'air-kindled': ['Silfo', 'Sílfide', 'Air Kindled', 'Primordial do Ar'],
    'water-kindled': ['Ondino', 'Ondina', 'Water Kindled', 'Primordial da Água'],
    'frost-kindled': ['Boreal', 'Boreal', 'Frost Kindled', 'Primordial do Gelo'],
    'flame-kindled': ['Ifrite', 'Ifrite', 'Flame Kindled', 'Primordial do Fogo'],
    'spark-kindled': ['Raijin', 'Raijin', 'Spark Kindled', 'Primordial do Relâmpago'],
    'acid-kindled': ['Slime', 'Slime', 'Acid Kindled', 'Primordial do Ácido'],
  }
  for (const [id, [name, feminine, original, former]] of Object.entries(variants)) {
    const ancestry = ancestries.find((entry) => entry.id === id)!
    expect(ancestry).toMatchObject({ name, original, type: 'Primordial' })
    expect(characterName(ancestry, 'feminine')).toBe(feminine)
    expect(currentAncestryName(former)).toBe(name)
  }
  expect(ancestries.find(({ id }) => id === 'fiend')?.name).toBe('Infernal')
  expect(ancestries.find(({ id }) => id === 'kobold')?.features.find(({ id }) => id === 'trap-craft')?.name).toBe('Armadilheiro')
})
