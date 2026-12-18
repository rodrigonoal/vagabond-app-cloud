import { expect, it } from 'vitest'
import type { Decisions } from '@vagabond/domain/choices'
import {
  catalog,
  earShapes,
  legacyIdentity,
  normalizeAppearance,
  randomAppearance,
} from '@vagabond/domain/appearance'
import { currentAncestryName } from '@vagabond/rulebook/character-names'
import { readCharacterBackup } from '@vagabond/domain/backup'
import { gmBackup, readGmBackup } from '@vagabond/domain/gm-table'
import {
  initialGmPresentationSettings,
  isPresentationMessage,
  projectGmScene,
} from '@vagabond/domain/gm-presentation'
import { serializeSheet } from '../apps/web/src/export/sheet'
import { advancedPlayClass } from './fixtures/class-play'
import { battleFixture } from './fixtures/gm-battle'

it('resolves former Portuguese labels and keeps the original character ID in both languages', () => {
  for (const name of ['Homem-rato', 'Homem-Rato', 'homem rato']) {
    expect(currentAncestryName(name)).toBe('Ratazana')
    expect(legacyIdentity(name).ancestry).toBe('ratman')
  }
  for (const gender of ['feminine', 'masculine'] as const) {
    const identity = { ancestry: 'ratman', gender }
    const { defaults } = catalog(identity)
    const { earShape: old, ...oldLook } = defaults
    const choices: Decisions = {
      ...advancedPlayClass('rogue', 1),
      resistance: '',
      ...identity,
      name: 'Luz',
      appearance: oldLook,
    }
    for (const english of [false, true]) {
      const file = serializeSheet(choices, english)
      expect(JSON.parse(file).identidade.ancestralidade.nome).toContain(english ? 'Ratman' : 'Ratazana')
      const legacy = file.replace('Ratazana (Homebrew)', 'Homem-rato')
      expect(readCharacterBackup(legacy)).toMatchObject({
        backup: { state: { ...identity, appearance: { ...oldLook, earShape: old } } },
      })
    }
  }
})

it('preserves hood and ear choices in backups and projects only the public appearance', () => {
  const { table, encounter, hero } = battleFixture()
  const actor = encounter.tokens.find((t) => t.heroId === hero.id)!
  const identity = { ancestry: 'ratman', gender: 'feminine' as const }
  for (const earShape of earShapes) {
    const appearance = normalizeAppearance(identity, { hair: 'hood', earShape })
    expect(appearance).toMatchObject({ hair: 'hood', earShape })
    hero.combat!.sprite = { ...identity, appearance }
    const backup = readGmBackup(gmBackup(table))
    expect(backup?.heroes.find((h) => h.id === hero.id)?.combat?.sprite?.appearance).toMatchObject(appearance)
    Object.assign(appearance, { privateNote: 'SECRET' })
    const scene = projectGmScene({ encounter, heroes: table.heroes }, initialGmPresentationSettings, 'pt')
    expect(scene.tokens.find((t) => t.id === actor.id)?.sprite).toMatchObject({
      portrait: { ...identity, appearance: { hair: 'hood', earShape } },
    })
    expect(JSON.stringify(scene)).not.toContain('SECRET')
    expect(isPresentationMessage({ type: 'scene', scene, revision: 1 })).toBe(true)
  }
})

it('samples all Ratazana faces and ears for each body independently of the wardrobe', () => {
  for (const gender of ['feminine', 'masculine'] as const) {
    const identity = { ancestry: 'ratman', gender }
    const looks = Array.from({ length: 400 }, (_, i) => randomAppearance(identity, i))
    expect(new Set(looks.map((a) => a.hair))).toEqual(new Set(catalog(identity).options.hair))
    expect(new Set(looks.map((a) => a.earShape))).toEqual(new Set(earShapes))
    expect(new Set(looks.map((a) => a.hair + '-' + a.earShape)).size).toBeGreaterThan(45)
  }
})
