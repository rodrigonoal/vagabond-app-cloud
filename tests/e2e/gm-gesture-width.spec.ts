import { test, expect } from '@playwright/test'
import { gmPresentationChannel, initialGmPresentationSettings, projectGmScene } from '@vagabond/domain/gm-presentation'
import type { CombatEffect } from '@vagabond/domain/gm-combat-effect'
import type { Portrait } from '@vagabond/domain/sprite'
import { gmBackup, gmStorageKey } from '@vagabond/domain/gm-table'
import { battleFixture } from '../fixtures/gm-battle'
import { selectChoice } from './selection'

const key = 'c'.repeat(24)
function paintedCenter(element: Element) {
  const canvas = element as HTMLCanvasElement
  const pixels = canvas.getContext('2d')!.getImageData(0, 0, canvas.width, canvas.height).data
  let sum = 0, count = 0
  for (let index = 0; index < pixels.length / 4; index++) {
    if (!pixels[index * 4 + 3]) continue
    sum += index % canvas.width
    count++
  }
  return sum / count
}
const examples: [Portrait, Partial<CombatEffect>][] = [
  [{ ancestry: 'orc' }, { gesture: 'fist' }],
  [{ ancestry: 'orc', left: 'axe', right: 'axe' }, { gesture: 'swing', hand: 'left' }],
  [{ ancestry: 'orc', left: 'axe', right: 'axe' }, { gesture: 'swing', hand: 'right' }],
  [{ ancestry: 'dwarf', left: 'shield', right: 'sword' }, { gesture: 'bash' }],
  [{ ancestry: 'spark-kindled', gender: 'feminine', right: 'torch', left: 'sword' }, { gesture: 'swing', hand: 'left' }],
  [{ ancestry: 'goblin', right: 'staff', left: 'knife' }, { gesture: 'cast', damageType: 'magic' }],
  [{ ancestry: 'draken', left: 'spear', right: 'hammer' }, { gesture: 'swing', hand: 'left' }],
  [{ ancestry: 'orc', gender: 'feminine', right: 'hammer', both: true }, { gesture: 'two' }],
  [{ ancestry: 'harpy', right: 'bow', both: true }, { gesture: 'bow' }],
  [{ ancestry: 'golem', right: 'crossbow', both: true }, { gesture: 'bolt' }],
  [{ ancestry: 'kobold', left: 'gun', right: 'lantern' }, { gesture: 'bullet', hand: 'left' }],
  [{ ancestry: 'fiend' }, { gesture: 'throw', flight: { prop: 'spear', hand: 'right', returning: false } }],
]

function study(facing: 'east' | 'west') {
  const { hero, encounter } = battleFixture()
  encounter.columns = 14
  encounter.rows = 9
  encounter.tokens = []
  encounter.enemies = []
  encounter.heroIds = []
  delete encounter.lighting
  const heroes = examples.map(([sprite], i) => {
    const id = i + 1
    encounter.heroIds.push(id)
    encounter.tokens.push({
      id, heroId: id, x: (i % 4) * 3 + 2, y: 2 + Math.floor(i / 4) * 2,
      kind: 'hero', name: '', symbol: 'initials', color: 'blue', facing,
    })
    return { ...hero, id, name: 'Actor ' + id, combat: { ...hero.combat!, sprite } }
  })
  encounter.tokens.push({
    id: 99, kind: 'npc', name: 'Target', x: facing === 'west' ? 0 : 13, y: 4,
    symbol: 'skull', color: 'red', publication: { visible: true },
  })
  // This comparison expects an identical resting raster after each gesture.
  return projectGmScene(
    { encounter, heroes }, { ...initialGmPresentationSettings, idleAnimations:false, names: false, heroHealth: false, healthBars: false }, 'pt'
  )
}

for (const facing of ['east', 'west'] as const) {
  test('two-handed Orc keeps her stance in GM and player windows facing ' + facing, async ({ page, context }, info) => {
    const { table, hero, encounter } = battleFixture()
    hero.combat!.attacks = [{ names: ['Martelo', 'Hammer'], damage: 'd8', range: 5, difficulty: 11, crit: 20 }]
    hero.combat!.sprite = { ancestry: 'orc', gender: 'feminine', right: 'hammer', both: true }
    encounter.tokens[0].facing = facing
    encounter.tokens[0].publication = { visible: true }
    encounter.tokens.find(t => t.enemyId === 1)!.x = facing === 'west' ? 2 : 4
    await page.setViewportSize({ width: 1550, height: 1010 })
    await page.addInitScript(([k, v]) => {
      localStorage.setItem(k, v)
      localStorage.setItem('vagabond-gm-presentation-settings',JSON.stringify({idleAnimations:false}))
      localStorage.setItem('vagabond-gm-map-labels', JSON.stringify({ names: false, conditions: false, health: false }))
    }, [gmStorageKey, gmBackup(table)])
    await page.goto('/mesa-local/gm')
    const button = (name: string) => page.getByRole('button', { name, exact: true }).first()
    await button('Diorama').click()
    await page.locator('.gm-grid [data-token="1"]').first().click()
    const [player] = await Promise.all([context.waitForEvent('page'), button('Exibir aos jogadores').click()])
    await player.setViewportSize({ width: 1320, height: 900 })
    const inspector = page.getByRole('region', { name: 'Participante selecionado' })
    await selectChoice(inspector.getByLabel('Ação para consultar'), 'weapon-0')
    const form = inspector.locator('.gm-strike')
    await form.getByLabel('Adicionar alvo').selectOption('creature-1')
    await button('Acertou').click()
    await form.getByLabel('Dano informado', { exact: true }).fill('4')
    const views = [page, player]
    const actors = views.map(v => v.locator('.gm-grid [data-token="1"]').first())
    const shot = async (stage: string) => Promise.all(views.map(async (view, i) => {
      const { x, y, width, height } = (await actors[i].boundingBox())!
      await view.screenshot({
        path: info.outputPath([facing, i ? 'player' : 'gm', stage].join('-') + '.png'),
        clip: { x: x + width / 2 - 200, y: y + height / 2 - 175, width: 400, height: 280 },
      })
    }))
    const image = (stage: string) => Promise.all(actors.map(actor =>
      actor.locator(stage).evaluate(el => (el as HTMLCanvasElement).toDataURL())))
    const original = await image('canvas.pixel-sprite')
    expect(original[0] === original[1]).toBe(true)
    await shot('rest')
    await Promise.all(views.map(view => view.evaluate(() => document.documentElement.style.setProperty('--gm-tempo', '15'))))
    await button('Confirmar ataque').click()
    await Promise.all(actors.map(actor => expect(actor.locator('.gm-gesture-arm')).toBeVisible()))
    await shot('prep')
    const prep = await image('.gm-gesture-arm')
    await Promise.all(actors.map(actor => expect(actor.locator('.gm-gesture-arm')).toHaveAttribute('data-phase', '0.52')))
    await shot('action')
    const strike = await image('.gm-gesture-arm')
    expect(strike[0] === prep[0]).toBe(false)
    expect(strike[0] === strike[1]).toBe(true)
    const bodies = await image('.gm-gesture-body')
    expect(bodies[0] === bodies[1]).toBe(true)
    await Promise.all(actors.map(actor => expect(actor.locator('.gm-gesture-arm')).toHaveCount(0)))
    expect(await image('canvas.pixel-sprite')).toEqual(original)
    await player.close()
  })

  test('equipment and gesture planes share the same scale and origin facing ' + facing, async ({ page }, info) => {
    await page.setViewportSize({ width: 1260, height: 900 })
    await page.addInitScript((k) => { window.name = 'vagabond-player-view-' + k }, key)
    await page.goto('/gm-apresentacao')
    const grid = page.locator('.gm-public-map')
    const send = async (messages: object[]) => page.evaluate(([k, batch]) => {
      const bc = new BroadcastChannel(k)
      for (const payload of batch) bc.postMessage(payload)
      bc.close()
    }, [gmPresentationChannel(key), messages] as const)
    const scene = study(facing)
    await expect(async () => {
      await send([{ type: 'scene', scene, revision: 1 }])
      await expect(grid.locator('canvas[data-grounded]')).toHaveCount(examples.length, { timeout: 500 })
    }).toPass({ timeout: 30000 })
    await page.waitForTimeout(330)
    const snapshot = () => grid.locator('canvas.pixel-sprite').evaluateAll(nodes =>
      nodes.map(el => (el as HTMLCanvasElement).toDataURL()))
    const original = await snapshot()
    await grid.screenshot({path: info.outputPath(facing + '-rest.png')})
    const start = new Date('2026-01-02T03:04:05')
    await page.clock.install({ time: start })
    await page.clock.pauseAt(new Date(start.getTime() + 1000))
    await send(examples.map(([, event], i) => ({
      type: 'impact', revision: 1, sequence: i + 1, attacker: i + 1, targets: [99],
      result: 'damage', damageType: 'slash', ...event,
    })))
    await expect(grid.locator('[data-gesture=throw]')).toHaveCount(1)
    // The browser runs Web Animations independently from the JS clock.
    // Inspect projectiles and the throwing hand at the same instant.
    const seek = (ms: number) => grid.evaluate((board, t) => {
      for (const shot of board.querySelectorAll('.gm-projectile')) {
        for (const movement of shot.getAnimations()) {
          movement.pause()
          movement.currentTime = t
        }
      }
    }, ms)
    await seek(0)
    const offHand = grid.locator('[data-token="2"] .gm-gesture-arm')
    const resting = await offHand.evaluate(paintedCenter)
    await grid.screenshot({ path: info.outputPath(facing + '-prep.png') })
    const spent = await grid.locator('[data-gesture=throw]').evaluate(marker => {
      const source = marker.querySelector<HTMLCanvasElement>('.pixel-sprite')!
      const moving = marker.querySelector<HTMLCanvasElement>('.gm-gesture-arm')!
      const a = source.getBoundingClientRect()
      return { extra: moving.width - source.width, pitch: Number.parseFloat(moving.style.width) / moving.width - a.width / source.width }
    })
    expect(spent.extra).toBeGreaterThan(0)
    expect(Math.abs(spent.pitch)).toBeLessThan(0.001)
    await page.clock.runFor(120)
    await expect(grid.locator('.gm-gesture-arm')).toHaveCount(examples.length)
    await seek(120)
    await grid.screenshot({ path: info.outputPath(facing + '-action.png') })
    const swing = await offHand.evaluate(paintedCenter) - resting
    expect(swing * (facing === 'west' ? 1 : -1)).toBeGreaterThan(0)
    const errors = await grid.locator('.gm-gesture-body').evaluateAll(planes => planes.flatMap(el => {
      const base = el as HTMLCanvasElement
      const sprite = base.parentElement!.querySelector<HTMLCanvasElement>('canvas.pixel-sprite')!
      const a = base.getBoundingClientRect(), b = sprite.getBoundingClientRect()
      const deltas = [a.bottom - b.bottom, a.left + a.width / 2 - b.left - b.width / 2,
        a.width - b.width / sprite.width * base.width, a.height - b.height]
      return deltas.some(x => Math.abs(x) > 0.1) ? [deltas] : []
    }))
    expect(errors).toEqual([])
    await page.clock.runFor(350)
    await expect(grid.locator('[data-gesture]')).toHaveCount(0)
    expect(await snapshot()).toEqual(original)
    await page.clock.resume()
  })
}
