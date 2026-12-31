import { it, expect } from 'vitest'
import { gmHeroActions } from '@vagabond/domain/gm-action-range'
import { gmHeroKit, gmEquipHero } from '@vagabond/domain/gm-equipment'
import { gmBackup, readGmBackup } from '@vagabond/domain/gm-table'
import { splitCloudDesk, restoreCloudDesk } from '@vagabond/domain/gm-cloud'
import { gmSharedSheetContext } from '@vagabond/domain/gm-hero-combat'
import { handMagic } from '@vagabond/domain/weapon-magic'
import { planStrike, startStrike } from '@vagabond/domain/gm-offense'
import { acceptsImpact, projectImpact } from '@vagabond/domain/gm-combat-effect'
import { initialGmPresentationSettings, projectGmScene } from '@vagabond/domain/gm-presentation'
import { livingFixture } from './fixtures/gm-living'
import { hazardField, stageArea } from '../apps/web/src/sheet/gm-effect-field'

for (const mode of ['torch', 'dual', 'shield', 'return', 'bow'] as const)
  it(mode + ' keeps an independent hand, copy and outcome', () => {
    const { hero, encounter, session, table, sheet, state } = livingFixture(mode)
    expect(readGmBackup(gmBackup(table))).toBeDefined()
    const action = gmHeroActions(hero, 'remote').find((a) => a.id.startsWith(mode === 'bow' ? 'weapon-' : 'throw-'))!
    const strike = startStrike({ type: 'hero', id: hero.id }, action, 'remote', hero)
    strike.targets = [{ type: 'creature', id: 1, name: 'Goblin' }]
    strike.outcome = 'fail'
  if (mode === 'return') strike.recall = true
    const plan = planStrike(table, session.id, encounter, strike)!
    const restored = readGmBackup(gmBackup(plan.next))!
    const cloud = restoreCloudDesk(JSON.parse(JSON.stringify(splitCloudDesk(plan.next))))!
    expect(cloud.heroes[0].combat).toEqual(restored.heroes[0].combat)
    const changed = restored.heroes[0],
      c = changed.combat!
    expect(plan.apply(plan.next)).toBe(plan.next)
    expect(plan.effects[0].result).toBe('miss')
    expect(c.equipment).toEqual(hero.combat?.equipment)
    if (mode === 'bow') {
      expect(plan.effects[0].flight).toBeUndefined()
      expect(c.sprite?.right).toBe('bow')
      return
    }
    expect(plan.effects[0].flight).toMatchObject({
      prop: 'knife',
      element: 'fire',
      hand: mode === 'dual' ? 'left' : 'right',
      returning: mode === 'return',
    })
    if (mode === 'return') {
      expect(c.sprite?.right).toBe('knife')
      expect(c.released).toBeUndefined()
      return
    }
    expect(c.released).toEqual(['dagger-1'])
    if (mode === 'dual') {
      expect(c.loadout?.left).toBeUndefined()
      expect(c.loadout?.right).toBe('weapon:dagger|2|1h')
      expect(handMagic(c)).toEqual({ right: 'cold' })
      expect(handMagic(hero.combat)).toEqual({ left: 'fire', right: 'cold' })
      expect(
        handMagic(gmSharedSheetContext(sheet, { ...state.tracking, concentration: [] }, state).combat),
      ).toBeUndefined()
      const projected = projectGmScene({ heroes: table.heroes, encounter }, initialGmPresentationSettings, 'en')
      expect(projected.tokens[0].sprite).toMatchObject({ imbuements: { left: 'fire', right: 'cold' } })
      expect(JSON.stringify(projected)).not.toContain('dagger-1')
    } else {
      expect(c.sprite?.left).toBe(mode)
      expect(c.sprite?.right).toBeUndefined()
      const kit = gmHeroKit(changed)
      kit.slots.right = 'weapon:dagger|1|1h'
      expect(gmEquipHero(changed, kit).combat?.released).toEqual([])
    }
  })

it('keeps a voluntary return separate from an ordinary release', () => {
  const { hero, table, encounter, session } = livingFixture()
  hero.combat!.weaponMagic![0].recall = 'willed'
  const action = gmHeroActions(hero, 'remote').find((a) => a.id.startsWith('throw-'))!
  const strike = startStrike({ type: 'hero', id: hero.id }, action, 'remote', hero)
  strike.targets = [{ type: 'creature', id: 1, name: 'Goblin' }]
  strike.outcome = 'fail'
  for (const recall of [false, true]) {
    const plan = planStrike(table, session.id, encounter, { ...strike, recall })!
    expect(plan.effects[0].flight?.returning).toBe(recall)
    expect(plan.next.heroes[0].combat?.sprite?.right).toBe(recall ? 'knife' : undefined)
  }
})

it('plays an empty hazard once with public sight and no private wall outline', () => {
  const { encounter, table } = livingFixture()
  encounter.tokens.push({
    id: 40,
    x: 4,
    y: 5,
    kind: 'object',
    symbol: 'wall',
    color: 'red',
    terrain: 'wall',
    name: 'secret',
    publication: { visible: false },
  })
  const scene = projectGmScene({ encounter, heroes: table.heroes }, initialGmPresentationSettings, 'en')
  const cue = hazardField(encounter, scene, {
    area: { origin: { x: 3, y: 5 }, tool: 'sphere', steps: 2, widthSteps: 0, heightSteps: 0 },
    type: 'fire',
    wall: false,
  })!
  expect(cue.field.cells.length).toBeLessThan(cue.audience!.cells.length)
  expect(stageArea([], cue)).toEqual([])
  const [wave, recipient] = stageArea([{attacker:1,targets:[2],visual:'burn',damageType:'fire',result:'damage',cues:['sorcerer-quickening','armor']}],cue)
  expect(wave.cues).toEqual(['sorcerer-quickening'])
  expect(recipient.cues).toContain('armor')
  const [unpublished] = stageArea([{ attacker: 45, targets: [1], damageType: 'magic', result: 'contact' }], cue)
  expect(projectImpact(unpublished, scene)).toBeUndefined()
  const event = projectImpact(
    { attacker: 0, targets: [], damageType: 'fire', field: cue.audience, result: 'contact' },
    scene,
  )!
  const message = { ...event, type: 'impact', revision: 4, sequence: 8 }
  expect(acceptsImpact(message, scene, 4, 7)).toBe(true)
  expect(acceptsImpact(message, scene, 4, 8)).toBe(false)
  expect(acceptsImpact({ ...message, field: { ...event.field, cells: [{ x: 0, y: -1 }] } }, scene, 4, 7)).toBe(false)
})
