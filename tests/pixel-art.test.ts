import winterFits from '../apps/web/src/art/titio-fit.json'
import { expect, test } from 'vitest'
import { ancestries } from '@vagabond/rulebook/people'
import { gmReferenceProfileById } from '@vagabond/rulebook/gm-reference-profiles'
import { catalog, normalizeAppearance, originId, randomAppearance } from '@vagabond/domain/appearance'
import { deriveCharacter } from '@vagabond/domain/character'
import { readCharacterBackup, rulesetVersion, schemaVersion, validateBackupChoices } from '@vagabond/domain/backup'
import { restoreCloudDesk, splitCloudDesk } from '@vagabond/domain/gm-cloud'
import { gmSharedSheetContext } from '@vagabond/domain/gm-hero-combat'
import { initialGmTable } from '@vagabond/domain/gm-table'
import { gmRepresentativeHeroes } from '@vagabond/domain/gm-generation-party'
import { validatedHero } from '../packages/server/src/heroes'
import { figures, fallback } from '../apps/web/src/art/creature-catalog'
import { buyer } from './fixtures/purchases'
import { advancedPlayClass } from './fixtures/class-play'

test('Orcs keep the original five swatches and offer each human skin tone once', () => {
  for (const gender of ['masculine', 'feminine'] as const) {
    const identity = { ancestry: 'orc', gender }
    const { defaults, options } = catalog(identity)
    expect(options.skin).toEqual(['jade', 'moss', 'stone', 'rose', 'umber', 'honey', 'sand', 'bronze', 'ebony'])
    expect(defaults.skin).toBe('moss')
    for (const skin of catalog({ ancestry: 'human', gender }).options.skin) {
      const appearance = { ...defaults, skin }
      expect(validateBackupChoices({ ...buyer, ...identity, appearance })?.appearance).toEqual(appearance)
    }
  }
})

test('old Kobold records keep their look and drop the obsolete tail selection', () => {
  for (const gender of ['masculine', 'feminine'] as const) {
    const identity = { ancestry: 'kobold', gender }
    const { defaults, options } = catalog(identity)
    expect(options).not.toHaveProperty('tailColor')
    expect(defaults).not.toHaveProperty('tailColor')
    expect(randomAppearance(identity, 113)).not.toHaveProperty('tailColor')
    for (const skin of options.skin) for (const outfit of options.outfit) {
      const expected = { ...defaults, skin, outfit }
      for (const tailColor of ['plum', 'element', 'skin']) {
        const appearance = { ...expected, tailColor }
        expect(validateBackupChoices({ ...buyer, ...identity, appearance })?.appearance).toEqual(expected)
      }
    }
  }
})

test('Harpy wings follow the dye until the player saves a separate color', () => {
  for (const gender of ['masculine', 'feminine'] as const) {
    const identity = { ancestry: 'harpy', gender }
    const { defaults, options } = catalog(identity)
    expect(defaults).not.toHaveProperty('wingColor')
    expect(randomAppearance(identity, 113)).not.toHaveProperty('wingColor')
    expect(normalizeAppearance(identity, { ...defaults, wingColor: 'retired' })).toEqual(defaults)
    for (const wingColor of options.wingColor!) {
      const appearance = { ...defaults, wingColor }
      expect(validateBackupChoices({ ...buyer, ...identity, appearance })?.appearance).toEqual(appearance)
      expect(normalizeAppearance({ ancestry: 'human' }, appearance)).not.toHaveProperty('wingColor')
    }
  }
})

test('all identities have compatible defaults, including legacy and changed identities', () => {
  for (const { id: ancestry } of ancestries) {
    expect(originId(ancestry)).toBe(ancestry)
    for (const gender of ['masculine', 'feminine'] as const) {
      const identity = { ancestry, gender }
      const { options, defaults } = catalog(identity)
      for (const [field, values] of Object.entries(options)) {
        if (field === 'trimColor' && ancestry === 'goblin' && gender === 'masculine') {
          expect(defaults).not.toHaveProperty('trimColor')
          continue
        }
        expect(values, ancestry + ' ' + field).toContain(
          field === 'wingColor' ? defaults.wingColor ?? defaults.dye :
            field === 'secondaryColor' ? defaults.secondaryColor ?? options.secondaryColor[0] :
            defaults[field as keyof typeof defaults]
        )
      }
      expect(normalizeAppearance(identity)).toEqual(defaults)
    }
  }
  expect(originId('')).toBe('human')
  expect(validateBackupChoices(buyer)).not.toHaveProperty('appearance')
  const appearance = { hair: 'braids', skin: 'retired', beard: 'trim', fabric: 'rose', outfit: 'robe', eyes: 123 }
  const parsed = validateBackupChoices({ ...buyer, ancestry: 'golem', appearance })
  const legacy = catalog({ ancestry: 'golem' }).defaults
  delete legacy.trimColor
  expect(parsed?.appearance).toEqual({ ...legacy, fabric: 'rose', outfit: 'robe' })
  expect(validateBackupChoices({ ...buyer, appearance, unknown: 1 })).toBeUndefined()
})

test('curated looks apply on first use and reset, preserving explicit saved options', () => {
  const identity = { ancestry: 'fiend', gender: 'feminine' as const }
  const first = normalizeAppearance(identity)
  expect(first).toMatchObject({ hair: 'curls', dye: 'pearl', skin: 'plum', outfit: 'coat', trimColor: 'ice' })
  expect(normalizeAppearance({ ancestry: 'fiend', gender: 'masculine' }).trimColor).toBe('crimson')
  const customized = { hair: 'tied', eyes: 'black', hornShape: 'swept', hornColor: 'ice', trimColor: 'jade' }
  expect(normalizeAppearance(identity, customized)).toEqual({ ...first, ...customized })
  expect(normalizeAppearance(identity)).toEqual(first)
  const draken = { ancestry: 'draken', gender: 'feminine' as const }
  expect(normalizeAppearance(draken, { outfit: 'overcoat', hornColor: 'coal' })).toMatchObject({
    hornColor: 'coal', tailStyle: 'spined',
  })
  expect(normalizeAppearance(draken)).toMatchObject({
    hair: 'ringlets', outfit: 'overcoat', hornColor: 'ivory', dye: 'ginger', tailStyle: 'tailless',
  })
})

test.each([
  ['goblin', 'masculine', 'cowl', 'vest', 'moss', 'coal', 'sun', 'indigo', undefined, { detail: 'rings' }],
  ['goblin', 'feminine', 'tied', 'mantle', 'jade', 'sun', 'sun', 'copper', 'copper'],
  ['orc', 'masculine', 'mane', 'waistcoat', 'moss', 'copper', 'umber', 'walnut', 'coal'],
  ['orc', 'feminine', 'crop', 'scarf', 'moss', 'coal', 'sun', 'rust', 'indigo'],
  ['centaur', 'masculine', 'tied', 'mantle', 'sand', 'coal', 'teal', 'teal', 'stone', { beard: 'full' }],
  ['centaur', 'feminine', 'tied', 'robe', 'sand', 'pearl', 'azure', 'pine', 'gold'],
  ['harpy', 'masculine', 'crest', 'robe', 'honey', 'plum', 'teal', 'teal', 'pearl'],
  ['harpy', 'feminine', 'crown', 'mantle', 'umber', 'coal', 'teal', 'pearl', 'pearl'],
  ['dwarf', 'masculine', 'braids', 'heavy-armor', 'sand', 'copper', 'moss', 'crimson', 'crimson', { beard: 'forked' }],
  ['dwarf', 'feminine', 'tied', 'medium-armor', 'honey', 'sun', 'teal', 'indigo', 'ice'],
  ['frost-kindled', 'masculine', 'crest', 'mantle', 'ice', 'indigo', 'teal', 'indigo', 'pearl'],
  ['frost-kindled', 'feminine', 'sweep', 'robe', 'pearl', 'azure', 'teal', 'indigo', 'ice'],
  ['draken', 'masculine', 'sweep', 'coat', 'ebony', 'coal', 'black', 'coal', 'gold', {
    hornShape: 'forked', hornColor: 'ice', tailStyle: 'spined', tailColor: 'ice', spineColor: 'ice',
  }],
  ['draken', 'feminine', 'ringlets', 'overcoat', 'sand', 'ginger', 'umber', 'crimson', 'copper', {
    detail: 'rings', hornShape: 'curved', hornColor: 'ivory', tailStyle: 'tailless', tailColor: 'element', spineColor: 'ivory',
  }],
  ['elf', 'masculine', 'crop', 'light-armor', 'honey', 'jade', 'teal', 'pine', 'pearl', { detail: 'jewel' }],
  ['golem', 'masculine', 'mask', 'light-armor', 'bronze', 'copper', 'azure', 'pine', 'coal', { detail: 'jewel' }],
  ['golem', 'feminine', 'crown', 'heavy-armor', 'stone', 'copper', 'plum', 'indigo', 'gold'],
  ['human', 'masculine', 'curls', 'coat', 'ebony', 'coal', 'sun', 'moss', 'jade', { beard: 'moustache' }],
  ['human', 'feminine', 'curls', 'court', 'honey', 'coal', 'teal', 'pine', 'gold', { detail: 'jewel' }],
  ['fiend', 'masculine', 'sweep', 'coat', 'rose', 'pearl', 'black', 'coal', 'crimson', {
    hornShape: 'upright', hornColor: 'slate',
  }],
  ['lepus', 'masculine', 'tuft', 'light-armor', 'pearl', 'pearl', 'rose', 'walnut', 'crimson'],
  ['lepus', 'feminine', 'tips', 'light-armor', 'coal', 'pearl', 'teal', 'pine', 'gold'],
  ['spark-kindled', 'masculine', 'crest', 'vest', 'sand', 'plum', 'azure', 'indigo', 'pearl', { lightningColor: 'gold' }],
  ['spark-kindled', 'feminine', 'streak', 'light-armor', 'honey', 'coal', 'sun', 'walnut', 'gold', {
    detail: 'eyepatch', lightningColor: 'gold',
  }],
  ['air-kindled', 'feminine', 'tied', 'mantle', 'bronze', 'ice', 'umber', 'indigo', 'pearl'],
  ['acid-kindled', 'masculine', 'foam', 'scarf', 'lime', 'jade', 'sun', 'walnut', 'lime'],
  ['acid-kindled', 'feminine', 'swirl', 'robe', 'amethyst', 'jade', 'ice', 'sun', 'plum', { detail: 'sparks' }],
  ['kobold', 'feminine', 'fins', 'hide', 'sun', 'copper', 'azure', 'pine', 'indigo'],
] as const)('curated %s %s starts with the selected colors and clothes', (
  ancestry, gender, hair, outfit, skin, dye, eyes, fabric, trimColor, features = {}
) => {
  const identity = { ancestry, gender }
  const chosen = { hair, outfit, skin, dye, eyes, fabric, ...(trimColor && { trimColor }), beard: 'none', detail: 'plain', ...features }
  expect(normalizeAppearance(identity)).toEqual(chosen)
  const npc = catalog(identity, 'bestiary').defaults
  expect(npc).not.toEqual(chosen)
  expect(validateBackupChoices({ ...buyer, ...identity, appearance: chosen })?.appearance).toEqual(chosen)
  const saved = { ...catalog(identity).defaults, ...npc, trimColor: 'ice' }
  expect(normalizeAppearance(identity, saved)).toEqual(saved)
})

test('new garment accents preserve saved trim, original pigments and bestiary colors', () => {
  for (const { id: ancestry } of ancestries) {
    for (const gender of ['masculine', 'feminine'] as const) {
      const identity = { ancestry, gender }
      const { trimColor, ...legacy } = catalog(identity).defaults
      expect(normalizeAppearance(identity, legacy)).toEqual(legacy)
      for (const color of ['gold', 'azure', trimColor])
        expect(normalizeAppearance(identity, { ...legacy, trimColor: color })).toEqual({ ...legacy, trimColor: color })
      const npc = catalog(identity, 'bestiary').defaults
      expect(normalizeAppearance(identity, npc).trimColor).toBeUndefined()
    }
  }
})

test('inventory and class leave appearance alone, while equipment follows valid hand assignments', () => {
  const appearance = normalizeAppearance(buyer, { outfit: 'court', hair: 'braids' })
  const state = {
    ...buyer,
    appearance,
    purchases: ['longsword', 'shield', 'longbow', 'medium-armor'].map((id) => ({ id, quantity: 1 })),
  }
  const original = deriveCharacter(state).sprite
  expect(original).toEqual(deriveCharacter({ ...state, heroClass: 'wizard', purchases: [] }).sprite)
  const armed = deriveCharacter({
    ...state,
    armor: 'medium-armor',
    weapons: [
      { item: 'shield', copy: 1, grip: '1h', hand: 'right' },
      { item: 'longsword', copy: 1, grip: '1h', hand: 'left' },
    ],
  })
  expect(armed.sprite).toMatchObject({ left: 'sword', right: 'shield', armor: 'medium', appearance })
  expect(deriveCharacter({ ...state, weapons: [{ item: 'longbow', copy: 1, grip: '2h' }] }).sprite).toMatchObject({
    left: undefined,
    right: 'bow',
    both: true,
    appearance,
  })
  expect(deriveCharacter(state).sprite).toEqual(original)
})

test('validated cloud saves and shared campaign snapshots retain cosmetic data', () => {
  const choices = advancedPlayClass('wizard', 5)
  const appearance = normalizeAppearance(choices, { dye: 'jade', outfit: 'vest' })
  const saved = validatedHero({ rulesetVersion, schemaVersion, estado: { ...choices, name: 'Rui', appearance } })
  const sheet = deriveCharacter(saved.estado)
  const table = initialGmTable()
  const [hero] = gmRepresentativeHeroes()
  table.heroes = [{ ...hero, combat: gmSharedSheetContext(sheet, saved.estado.tracking).combat }]
  const restored = restoreCloudDesk(JSON.parse(JSON.stringify(splitCloudDesk(table))))
  expect(restored?.heroes[0].combat?.sprite).toMatchObject({ appearance, ancestry: choices.ancestry })
})

test('bestiary audit keeps beasts out of humanoid sprite groups', () => {
  for (const { id, type, source } of gmReferenceProfileById.values()) {
    if (source === 'titio') {
      expect(winterFits).toHaveProperty(id + '.key', 'titio/' + id.slice(6))
      continue
    }
    const figure = figures.get(id) ?? fallback
    expect(figure, id).not.toBe(fallback)
    if (type.includes('Beast')) {
      expect(figure, id).toHaveProperty('mask')
    }
    if (id.startsWith('alligator-crocodile')) expect(figure).toMatchObject({ mask: 'crocodile' })
  }
  expect([...figures.keys()].filter((id) => !gmReferenceProfileById.has(id))).toEqual([])
})

test('cosmetic changes keep compatible choices and reject incompatible legacy combinations', () => {
  const look = normalizeAppearance(
    { ancestry: 'human' },
    { beard: 'trim', hair: 'tied', fabric: 'rose', outfit: 'tunic' }
  )
  for (const { id: ancestry } of ancestries) {
    const identity = { ancestry, gender: 'feminine' as const }
    expect(catalog(identity).options.beard).toEqual(['none'])
    const changed = normalizeAppearance(identity, look)
    expect(changed).toMatchObject({ beard: 'none', fabric: 'rose' })
    const { options } = catalog(identity)
    for (const key of ['hair', 'outfit'] as const) {
      expect(options[key]).toContain(changed[key])
      for (const value of options[key]) {
        expect(normalizeAppearance(identity, { ...look, [key]: value })[key]).toBe(value)
      }
    }
    expect(validateBackupChoices({ ...buyer, ...identity, appearance: look })?.appearance).toEqual(changed)
  }
  expect(normalizeAppearance({ ancestry: 'human' }, { outfit: 'tunic', hair: 'crest' })).toMatchObject({
    outfit: 'vest',
    hair: 'buzz',
  })
  expect(normalizeAppearance({ ancestry: 'goblin' }, { outfit: 'court' }).outfit).toBe('mantle')
  expect(normalizeAppearance({ ancestry: 'elf' }, look).beard).toBe('none')
  expect(normalizeAppearance({ ancestry: 'flame-kindled' }, { dye: 'ice' }).dye).toBe('rose')
})

test('1024 seeds per base are reproducible, coordinated and valid before normalization', () => {
  for (const { id: ancestry } of ancestries)
    for (const gender of ['masculine', 'feminine'] as const) {
      const p = { ancestry, gender }
      const { options } = catalog(p)
      const keys = Object.keys(options) as (keyof typeof options)[]
      const seen = new Set<string>()
      for (let seed = 0; seed < 1024; seed++) {
        const a = randomAppearance(p, seed)
        const wrong = keys.find((key) => {
          if (key === 'secondaryColor' && a.outfit !== 'laurewind') return a.secondaryColor !== undefined
          const value = key === 'wingColor' ? a.wingColor ?? a.dye : a[key]
          return !(options[key] as readonly string[]).includes(value)
        })
        if (
          wrong ||
          a.fabric === a.skin ||
          a.eyes === a.skin ||
          (options.dye.length > 1 && (a.dye === a.skin || a.dye === a.fabric))
        )
          throw Error(JSON.stringify({ p, seed, a, wrong }))
        seen.add(JSON.stringify(a))
      }
      const mage = { ...p, heroClass: 'wizard' }
      expect(randomAppearance(mage, 17)).toEqual(randomAppearance(p, 17))
      expect(seen.size, ancestry + ' ' + gender).toBeGreaterThan(600)
    }
}, 20000)

test('Draken horn and tail swatches persist through backups, cloud validation and GM copies', () => {
  const appearance = normalizeAppearance(buyer, { hornColor: 'plum', tailColor: 'ice' })
  const state = { ...buyer, name: 'Juno', appearance }
  const file = { schemaVersion, rulesetVersion, estado: state }
  expect(appearance).toMatchObject({ hornColor: 'plum', tailColor: 'ice' })
  const imported = readCharacterBackup(JSON.stringify(file))
  expect(imported).toMatchObject({ backup: { state: { appearance }, character: { sprite: { appearance } } } })
  const saved = validatedHero(file)
  const table = initialGmTable()
  table.heroes = [
    {
      ...gmRepresentativeHeroes()[0],
      combat: gmSharedSheetContext(deriveCharacter(saved.estado), saved.estado.tracking).combat,
    },
  ]
  const copy = restoreCloudDesk(JSON.parse(JSON.stringify(splitCloudDesk(table))))
  expect(copy?.heroes[0].combat?.sprite).toMatchObject({ appearance, element: 'acid' })
  expect(normalizeAppearance(buyer, { hornColor: 'archived' })).toMatchObject({
    hornColor: 'ice',
    tailColor: 'ice',
  })
  expect(normalizeAppearance(buyer, { outfit: 'coat' })).toMatchObject({
    hornShape: 'curved', tailColor: 'element', spineColor: 'ivory',
  })
  expect(normalizeAppearance({ ancestry: 'fiend' }, { outfit: 'coat' }).hornShape).toBe('ram')
  expect(normalizeAppearance({ ancestry: 'elf' }, appearance)).not.toHaveProperty('tailColor')
  expect(normalizeAppearance({ ancestry: 'human' }, appearance)).not.toHaveProperty('hornColor')
  for (const field of ['hornColor', 'tailColor'] as const) {
    const drawn = new Set(Array.from({ length: 1024 }, (_, i) => randomAppearance(buyer, i)[field]))
    expect(drawn).toEqual(new Set(catalog(buyer).options[field]))
  }
})

test('integrated braided and forked beards are exclusive to masculine dwarves', () => {
  for (const { id: ancestry } of ancestries) {
    for (const gender of ['masculine', 'feminine'] as const) {
      const identity = { ancestry, gender }
      const { options } = catalog(identity)
      for (const beard of ['braided', 'forked'] as const) {
        const eligible = ancestry === 'dwarf' && gender === 'masculine'
        expect(options.beard.some((choice) => choice === beard)).toBe(eligible)
        expect(normalizeAppearance(identity, { beard }).beard === beard).toBe(eligible)
      }
    }
  }
})
