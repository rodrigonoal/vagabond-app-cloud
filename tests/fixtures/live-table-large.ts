import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import type { HeroRecord } from '@vagabond/contracts/heroes'
import { deriveCharacter } from '@vagabond/domain/character'
import { feetPerSquare, metersPerSquare } from '@vagabond/domain/distance'
import { gmTurnToken } from '@vagabond/domain/gm-facing'
import { gmSharedSheetContext } from '@vagabond/domain/gm-hero-combat'
import { gmCreatureFootprint, gmSetDruidForm } from '@vagabond/domain/gm-size'
import { newEncounter } from '@vagabond/domain/gm-table'
import type { GmEncounter, GmEnemy, GmHero, GmMapAsset, GmOverlay, GmToken } from '@vagabond/domain/gm-table'
import { currentResources } from '@vagabond/domain/sheet-tracking'
import { creatureEncounterHp, creatureVariants, gmEncounterCreatureById } from '@vagabond/rulebook/gm-creatures'

export const largeDemoNames = ['Galerias da Cisterna', 'Várzea do Corvo', 'Fortaleza da Vigia Partida'] as const
const layouts = [
  { image: 'dungeon', columns: 40, rows: 30, tint: '#d3bb9a',
    heroes: [[4, 5], [6, 6], [8, 5], [5, 6]], companions: [[4, 7], [5, 3], [34, 24]],
    foes: [[20, 15], [31, 17], [17, 26]], hidden: [10, 5] },
  { image: 'outdoor', columns: 50, rows: 40, tint: '#d7dfbd',
    heroes: [[9, 25], [11, 23], [18, 19], [14, 25]], companions: [[11, 24], [16, 16], [40, 13]],
    foes: [[27, 21], [31, 24], [34, 25]], hidden: [24, 19] },
  { image: 'fortress', columns: 30, rows: 25, tint: '#e1d3bb',
    heroes: [[4, 13], [7, 15], [8, 11], [13, 19]], companions: [[7, 17], [8, 5], [25, 16]],
    foes: [[22, 16], [18, 13], [19, 20]], hidden: [11, 11] },
] as const

export function largeDemoHero(record: HeroRecord, base: GmHero): GmHero {
  const character = deriveCharacter(record.estado)
  const { effective, conditions, combat } = gmSharedSheetContext(character, record.estado.tracking)
  const { hp, maxHp, mana, maxMana } = currentResources(character, record.estado.tracking)
  return { ...base, hp, maxHp, mana, maxMana, conditions, combat, armor: effective.armor,
    speed: effective.speed === null ? null : effective.speed * metersPerSquare / feetPerSquare,
    saves: { fortitude: effective.saves[0].difficulty, reflex: effective.saves[1].difficulty, will: effective.saves[2].difficulty } }
}

type Position = readonly [number, number]
function enemy(id: number, profileId: string, name: string, kind: 'npc' | 'enemy', variant = 0): GmEnemy {
  const profile = gmEncounterCreatureById.get(profileId)!
  assert.ok(profile, profileId)
  const hp = creatureEncounterHp(profile, variant)
  assert.ok(hp, profileId)
  return { id, profileId, name, kind, variant, hp, maxHp: hp, armor: profile.armor,
    morale: creatureVariants(profile)[variant].morale, conditions: [], attacks: '',
    color: kind === 'npc' ? 'green' : 'red', symbol: kind === 'npc' ? 'paw' : 'skull' }
}

const marker = (id: number, name: string, [x, y]: Position): GmToken =>
  ({ id, instanceId: randomUUID(), x, y, kind: 'object', name, color: 'ink', symbol: 'initials', width: 1, height: 1 })
const area = (id: number, data: Omit<GmOverlay, 'id' | 'instanceId'>): GmOverlay =>
  ({ ...data, id, instanceId: randomUUID() })

export async function makeLargeDemo(heroes: readonly GmHero[],
  upload: (name: string, image: Buffer) => Promise<GmMapAsset>) {
  const encounters: GmEncounter[] = []
  const maps: GmMapAsset[] = []
  for (const [index, layout] of layouts.entries()) {
    const { image, columns, rows, tint } = layout
    const name = largeDemoNames[index]
    const map = await upload(name, await readFile(new URL('./live-table-' + image + '.png', import.meta.url)))
    maps.push(map)
    const foes = [
      enemy(4, 'skeleton', 'Sentinela', 'enemy'),
      enemy(5, 'bandit', 'Batedor', 'enemy'),
      enemy(6, index === 2 ? 'achaierai' : 'ogre', 'Guardião', 'enemy'),
      enemy(7, 'goblin', 'Vigia oculto', 'enemy'),
    ]
    const companions = [
      enemy(1, 'dog', 'Fagulha', 'npc', 1),
      enemy(2, 'bat-giant', 'Bruma', 'npc'),
      enemy(3, 'alligator-crocodile', 'Junco', 'npc'),
    ]
    const enemies = [...companions, ...foes]
    const structure = { columns, rows }
    const tokens = [
      ...heroes.map((hero, slot): GmToken => ({ ...marker(slot + 1, hero.name, layout.heroes[slot]),
        heroId: hero.id, kind: 'hero', color: hero.color ?? 'ink', symbol: hero.symbol ?? 'initials' })),
      ...enemies.map((creature, slot): GmToken => {
        const position = slot < 3 ? layout.companions[slot] : layout.foes[slot - 3] ?? layout.hidden
        const base: GmToken = { ...marker(slot + 5, creature.name, position), ...gmCreatureFootprint(creature),
          enemyId: creature.id, kind: creature.kind!, color: creature.color!, symbol: creature.symbol!,
          // The GM allows these two allies to spend an Action when commanded.
          ...(slot === 0 || slot === 1 ? { creatureRush: true } : {}),
          ...(slot === 6 && { publication: { visible: false } }) }
        return slot === 2 ? gmTurnToken(structure, base, 1) : base
      }),
      { ...marker(12, 'Barreira oculta', layout.hidden), terrain: 'wall' as const, publication: { visible: false } },
    ]
    const encounter: GmEncounter = { ...newEncounter(index + 2), ...structure, name, tokens, enemies,
      heroIds: heroes.map(({ id }) => id), gridStyle: { visible: true, opacity: .48, color: tint },
      underlay: { src: map.src, assetId: map.id, x: 0, y: 0, width: columns, height: rows, scale: 100 },
      overlays: [
        area(1, { name: 'Aura publicada', public: true, tool: 'aura', origin: { x: columns - 14, y: 12 }, steps: 3,
          widthSteps: 0, heightSteps: 0, color: 'amber', opacity: .34 }),
        area(2, { name: 'Linha publicada', public: true, tool: 'line', origin: { x: columns - 19, y: rows - 9 },
          end: { x: columns - 8, y: rows - 14 }, steps: 4, widthSteps: 1, heightSteps: 1, color: 'teal', opacity: .28 }),
        area(3, { name: 'Área oculta', public: false, tool: 'cube', origin: { x: 13, y: 13 },
          steps: 0, widthSteps: 0, heightSteps: 0, color: 'red', opacity: .35 }),
      ],
    }
    const placed = index === 2 ? gmSetDruidForm(encounter, heroes[3], { profileId: 'lizard-giant-draco', variant: 0, continual: true })
      : encounter
    if (index === 2) assert.equal(placed.druidForms?.[0]?.profileId, 'lizard-giant-draco')
    encounters.push(placed)
  }
  return { maps, encounters }
}
