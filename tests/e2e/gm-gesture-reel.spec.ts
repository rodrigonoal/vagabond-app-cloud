import { test, expect } from '@playwright/test'
import {
  gmPresentationChannel,
  initialGmPresentationSettings,
  isPresentationMessage,
  projectGmScene,
} from '@vagabond/domain/gm-presentation'
import type { CombatEffect } from '@vagabond/domain/gm-combat-effect'
import type { Portrait } from '@vagabond/domain/sprite'
import { battleFixture } from '../fixtures/gm-battle'

const key = 'b'.repeat(24)
const channel = gmPresentationChannel(key)
type Set = [Partial<Portrait>, Partial<CombatEffect>][]
const scenes: Set[] = [
  [
    [
      { left: 'cards', right: 'knife' },
      { gesture: 'card', hand: 'left' },
    ],
    [
      { left: 'knife', right: 'cards' },
      { gesture: 'card', hand: 'right' },
    ],
    [
      { left: 'wand', right: 'knife' },
      { gesture: 'missile', hand: 'left', damageType: 'magic' },
    ],
    [
      { left: 'knife', right: 'cards' },
      { gesture: 'cast', damageType: 'magic' },
    ],
  ],
  [
    [{}, { gesture: 'fist' }],
    [
      { ancestry: 'elf', left: 'fist', right: 'torch' },
      { gesture: 'fist', hand: 'left' },
    ],
    [{ ancestry: 'orc', right: 'fist', left: 'knife' }, { gesture: 'fist' }],
    [
      { ancestry: 'harpy', right: 'fist', left: 'fist', armor: 'heavy' },
      { gesture: 'fist', hand: 'left' },
    ],
  ],
  [
    [
      { right: 'knife', left: 'lantern' },
      { gesture: 'swing', guard: true },
    ],
    [
      { ancestry: 'dwarf', left: 'sword', right: 'knife' },
      { gesture: 'swing', hand: 'left', guard: true },
    ],
    [{ ancestry: 'centaur', right: 'axe', both: true }, { gesture: 'two' }],
    [
      { ancestry: 'draken', left: 'shield', right: 'sword' },
      { gesture: 'bash', hand: 'left' },
    ],
  ],
  [
    [{ ancestry: 'kobold', right: 'bow', both: true }, { gesture: 'bow' }],
    [{ ancestry: 'golem', right: 'crossbow', both: true }, { gesture: 'bolt' }],
    [{ ancestry: 'changeling', right: 'gun' }, { gesture: 'bullet' }],
    [{ ancestry: 'fiend', right: 'gun', both: true }, { gesture: 'bullet' }],
  ],
  [
    [
      { ancestry: 'halfling', left: 'shield' },
      { gesture: 'throw', flight: { prop: 'knife', hand: 'right', returning: false } },
    ],
    [
      { ancestry: 'human', right: 'axe' },
      { gesture: 'throw', hand: 'left', flight: { prop: 'spear', hand: 'left', returning: false } },
    ],
    [
      { ancestry: 'goblin', right: 'focus' },
      { gesture: 'cast', damageType: 'magic' },
    ],
    [
      { ancestry: 'air-kindled', left: 'staff' },
      { gesture: 'missile', hand: 'left', damageType: 'shock' },
    ],
  ],
]

function board(actors: Set) {
  const { hero, encounter } = battleFixture()
  encounter.columns = 14
  encounter.rows = 8
  encounter.tokens = []
  encounter.enemies = []
  encounter.heroIds = []
  delete encounter.lighting
  const heroes = [...actors, ...actors].map(([gear], i) => {
    const id = i + 1,
      east = i % 2 === 0,
      target = i >= 4
    const x = east ? (target ? 5 : 2) : target ? 8 : 11
    const y = i % 4 < 2 ? 2 : 6
    encounter.heroIds.push(id)
    encounter.tokens.push({
      id,
      heroId: id,
      x,
      y,
      kind: 'hero',
      name: '',
      symbol: 'initials',
      color: 'blue',
      facing: east ? 'east' : 'west',
    })
    const sprite: Portrait = target
      ? { ancestry: 'orc', right: 'sword', left: 'shield' }
      : { ancestry: 'spark-kindled', gender: 'feminine', ...gear }
    return { ...hero, id, name: 'Actor ' + id, combat: { ...hero.combat!, sprite } }
  })
  return projectGmScene(
    { encounter, heroes },
    { ...initialGmPresentationSettings, idleAnimations: false, names: false, heroHealth: false, healthBars: false },
    'pt'
  )
}

test('the public combat sequence keeps the right props, releases and returns to idle', async ({ page }, info) => {
  test.setTimeout(110000)
  await page.setViewportSize({ width: 1120, height: 720 })
  await page.addInitScript((k) => {
    window.name = 'vagabond-player-view-' + k
  }, key)
  await page.goto('/gm-apresentacao')
  const grid = page.locator('.gm-public-map')
  const send = async (messages: object[]) =>
    page.evaluate(
      ([k, batch]) => {
        const bc = new BroadcastChannel(k)
        for (const payload of batch) bc.postMessage(payload)
        bc.close()
      },
      [channel, messages] as const
    )
  let revision = 0
  const show = async (scene: ReturnType<typeof board>) => {
    const packet = { type: 'scene', scene, revision: ++revision }
    expect(isPresentationMessage(packet)).toBe(true)
    await send([packet])
    if (revision === 1)
      await expect(async () => {
        await send([packet])
        await expect(grid.locator('canvas[data-grounded]')).toHaveCount(8, { timeout: 500 })
      }).toPass({ timeout: 30000 })
    await page.waitForTimeout(330)
  }
  await page.evaluate(() => {
    const seen: string[] = []
    Object.assign(window, { seen })
    new MutationObserver((changes) => {
      for (const change of changes) {
        const marker = change.target as HTMLElement
        if (change.attributeName === 'data-gesture' && marker.dataset.gesture)
          seen.push(marker.dataset.token + ' ' + marker.dataset.gesture)
        for (const node of change.addedNodes) {
          if (!(node instanceof HTMLElement)) continue
          if (node.dataset.prop) seen.push(node.dataset.prop)
          if (node.classList.contains('gm-gesture-light') && node.style.transform.startsWith('matrix'))
            seen.push('lit')
        }
      }
    }).observe(document.body, {
      attributes: true,
      attributeFilter: ['data-gesture'],
      childList: true,
      subtree: true,
    })
  })
  const snapshots = () =>
    grid
      .locator('canvas.pixel-sprite')
      .evaluateAll((nodes) => nodes.map((el) => (el as HTMLCanvasElement).toDataURL()))
  for (const [n, actors] of scenes.entries()) {
    const scene = board(actors)
    if (n === 2) {
      const sprite = scene.tokens.find((t) => t.id === 1)?.sprite
      if (sprite && 'portrait' in sprite) sprite.imbuements = { right: 'fire' }
    }
    await show(scene)
    const initial = await snapshots()
    await send(
      actors.map(([, effect], i) => ({
        type: 'impact',
        revision,
        sequence: 4 * n + i + 1,
        attacker: i + 1,
        targets: [i + 5],
        result: 'damage',
        damageType: 'slash',
        ...effect,
      }))
    )
    await page.waitForTimeout(950)
    const seen = await page.evaluate(() => (window as unknown as { seen: string[] }).seen.splice(0))
    for (const [i, [, move]] of actors.entries()) expect(seen).toContain(i + 1 + ' ' + move.gesture)
    if (n === 0) expect(seen.filter((x) => x === 'card')).toHaveLength(2)
    if (n === 2) expect(seen).toEqual(expect.arrayContaining(['5 block', 'lit']))
    if (n === 3) expect(seen).toEqual(expect.arrayContaining(['arrow', 'bolt', 'bullet']))
    if (n === 4) expect(seen).toEqual(expect.arrayContaining(['knife', 'spear', 'missile']))
    await expect(grid.locator('[data-gesture], .gm-projectile')).toHaveCount(0)
    const recovered = await snapshots()
    expect(recovered.map((image, index) => image === initial[index]), `recovery in scene ${n}`).toEqual(initial.map(() => true))
  }
  const holding = board(scenes[1])
  for (const token of holding.tokens) {
    if (token.id < 5) continue
    token.kind = 'marker'
    token.sprite = { id: 'goblin' }
    token.attachment = { parent: token.id - 4, pose: token.id < 7 ? 'grapple' : 'two-handed' }
    token.x += token.id % 2 ? -2 : 2
  }
  await show(holding)
  await expect(grid.locator('[data-grappling]')).toHaveCount(2)
  await expect(grid.locator('[data-held-by]')).toHaveCount(2)
  await page.waitForTimeout(300)
  await grid.screenshot({ path: info.outputPath('grapple.png') })
  await send(
    [3, 4].map((attacker) => ({
      type: 'impact',
      revision,
      sequence: 30 + attacker,
      attacker,
      targets: [1],
      gesture: 'bully',
      result: 'contact',
      damageType: 'blunt',
    }))
  )
  await page.waitForTimeout(850)
  const seen = await page.evaluate(() => (window as unknown as { seen: string[] }).seen)
  expect(seen).toEqual(expect.arrayContaining(['3 bully', '4 bully']))
  await expect(grid.locator('[data-gesture], .gm-grapple-arm, .gm-carry-grip, .gm-grapple-body')).toHaveCount(0)
})
