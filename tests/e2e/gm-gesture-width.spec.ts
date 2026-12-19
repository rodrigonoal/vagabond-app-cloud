import { test, expect } from '@playwright/test'
import { gmPresentationChannel, initialGmPresentationSettings, projectGmScene } from '@vagabond/domain/gm-presentation'
import type { CombatEffect } from '@vagabond/domain/gm-combat-effect'
import { heldProp, type Portrait } from '@vagabond/domain/sprite'
import { equipment } from '@vagabond/rulebook/gear'
import { weaponGrips } from '@vagabond/domain/gear'
import { ancestries } from '@vagabond/rulebook/people'
import { catalog } from '@vagabond/domain/appearance'
import { gmBackup, gmStorageKey } from '@vagabond/domain/gm-table'
import { battleFixture } from '../fixtures/gm-battle'
import { selectChoice } from './selection'

test('both wrists stay on every two-handed weapon across the wardrobe', async ({ page }) => {
  test.setTimeout(120000)
  const families = [...new Set(equipment.filter(item => weaponGrips(item).includes('2h')).map(item => heldProp(item, 'weapon', 2)))]
  const wardrobe = ancestries.flatMap(({ id }) => (['masculine', 'feminine'] as const).flatMap(gender =>
    catalog({ ancestry: id, gender }).options.outfit.map(outfit => ({ id, gender, outfit }))))
  await page.goto('/mesa-local/gm')
  const issues = await page.evaluate(async ({ families, wardrobe }) => {
    const module = '/src/marionette/player.ts'
    const { playerRig } = await import(module) as typeof import('../../apps/web/src/marionette/player')
    const skin = '/src/marionette/skin.ts'
    const { initial } = await import(skin) as typeof import('../../apps/web/src/marionette/skin')
    const art = '/src/art/miniature.ts'
    const { nativeSize, fixed, miniature } = await import(art) as typeof import('../../apps/web/src/art/miniature')
    const brushes = '/src/art/pixels.ts'
    const { pixels, headroom } = await import(brushes) as typeof import('../../apps/web/src/art/pixels')
    const gems = new Set([26, 27, 28, 29, 48].map(index => parseInt(fixed[index].slice(1), 16)))
    const canvas = Object.assign(document.createElement('canvas'), { width: 224, height: 120 })
    const ctx = canvas.getContext('2d', { willReadFrequently: true })!
    const failures: string[] = []
    for (const { id, gender, outfit } of wardrobe) {
      const portrait = { ancestry: id, gender, appearance: initial(id, gender, outfit).appearance }
      const base = playerRig(portrait, false)
      for (const right of families) {
        const motion = right === 'bow' ? 'Bow' : right === 'crossbow' ? 'Crossbow' : right === 'gun' ? 'Firearm'
          : right === 'shield' ? 'Block' : 'Great axe'
        const look = { ...portrait, right, both: true }
        const actor = playerRig(look, false)
        const label = `${id} ${gender} ${outfit} ${right}`
        const originalGrip = motion === 'Great axe' && right !== 'axe'
        if (originalGrip) {
          let span: number[] | undefined
          miniature({ ...pixels(ctx, undefined, { top: headroom }), grips([front, rear]) {
            if (rear) span = [rear[0] - front[0], rear[1] - front[1]]
          } }, look)
          const mounted = actor.frame('Rest', 0).mounts.span
          if (!span || !mounted || span[0] !== mounted[0] || span[1] !== mounted[1])
            failures.push(`${label}: changed the painted grip spacing`)
        }
        const margin = (canvas.width - nativeSize(look)) / 2
        for (const facing of [actor, playerRig(look, true)]) {
          facing.paint(ctx, 'Rest', 0)
          for (const edge of [0, canvas.width - margin]) {
            const ink = new Uint32Array(ctx.getImageData(edge, 0, margin, canvas.height).data.buffer)
            if (ink.some(Boolean)) failures.push(`${label}: clipped ${facing.east ? 'east' : 'west'}`)
          }
          if (right === 'staff') {
            const cast = facing.paint(ctx, 'Cast', .52)
            const [across, down] = facing.grip(cast, 'right', true)
            const column = canvas.width / 2 + (across - 48) * (facing.east ? -1 : 1)
            const [red, green, blue] = ctx.getImageData(Math.floor(column), Math.floor(down + headroom), 1, 1).data
            if (!gems.has(red << 16 | green << 8 | blue)) failures.push(`${label}: cast missed crystal`)
          }
        }
        for (const phase of [0, .4, .52, .76, 1]) {
          const { rig, mounts } = actor.frame(motion, phase)
          const { primary, secondary, support } = rig.sockets
          if (right !== 'axe' && !mounts.right) failures.push(`${label}: missing actual item`)
          if (!support || Math.hypot(secondary[0] - support[0], secondary[1] - support[1]) > 1.5)
            failures.push(`${label} at ${phase}: missing support grip`)
          if (motion === 'Great axe' && (phase === 0 || phase === 1)) {
            const [left, top] = base.rest.sockets.secondary
            const drift = Math.hypot(secondary[0] - left, secondary[1] - top)
            if (drift > (originalGrip ? 0 : 1.5) || Math.abs(primary[1] - secondary[1]) > (secondary[0] - primary[0]) / 4)
              failures.push(`${label} at ${phase}: not resting on the lower hand`)
          }
        }
      }
    }
    return failures.slice(0, 20)
  }, { families, wardrobe })
  expect(issues).toEqual([])
})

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

test('native two-hand illustrations keep their labels and recover after contact', async ({ page, context }, info) => {
  const { table, hero, encounter } = battleFixture()
  const props = ['axe', 'sword', 'hammer', 'club', 'spear', 'staff', 'shield', 'bow', 'crossbow', 'gun'] as const
  table.heroes = props.map((right, index) => ({ ...hero, id: index + 1, name: right,
    combat: { ...hero.combat!, sprite: { ancestry: 'elf', armor: 'light', right, both: true } } }))
  encounter.tokens = table.heroes.map(({ id, name }, index) => ({
    id, heroId: id, x: index % 5 * 3 + 1, y: index < 5 ? 2 : 5, kind: 'hero', name, symbol: 'initials',
    color: 'blue', facing: index % 2 ? 'east' : 'west', publication: { visible: true },
  }))
  Object.assign(encounter, { heroIds: table.heroes.map(actor => actor.id), enemies: [], columns: 15, rows: 8 })
  delete encounter.lighting
  await page.setViewportSize({ width: 1680, height: 1080 })
  await page.addInitScript(([key, backup]) => {
    localStorage.setItem(key, backup)
    localStorage.setItem('vagabond-gm-presentation-settings', JSON.stringify({ idleAnimations: false }))
  }, [gmStorageKey, gmBackup(table)])
  await page.goto('/mesa-local/gm?battlefield=3d')
  await page.getByRole('button', { name: 'Diorama', exact: true }).first().click()
  const [viewer] = await Promise.all([page.waitForEvent('popup'), page.getByRole('button', { name: 'Exibir aos jogadores' }).click()])
  await Promise.all([page, viewer].map(async view => {
    const grid = view.locator('.gm-grid')
    const stage = grid.locator('canvas[data-engine=three3d][data-battlefield=ready]')
    await expect(stage).toHaveAttribute('data-actor-ids', '1,2,3,4,5,6,7,8,9,10')
    await view.evaluate(async () => {
      await document.fonts.ready
      const modulePath = '/src/sheet/gm-vfx.ts'
      await (await import(modulePath)).combatAtlas()
      document.documentElement.style.setProperty('--gm-tempo', '1')
    })
    if (view === viewer) {
      const labels = grid.locator('.gm-public-marker-label[data-positioned]')
      await expect(labels).toHaveCount(props.length)
      expect(await labels.evaluateAll(nodes => nodes.every(label => {
        const marker = label.closest('[data-token]')!.getBoundingClientRect(), box = label.getBoundingClientRect()
        return Math.abs(marker.x + marker.width / 2 - box.x - box.width / 2) < marker.width / 2
      }))).toBe(true)
    }
  }))
  const views = [page, viewer]
  const capture = (state: string) => Promise.all(views.map(view =>
    view.locator('.gm-grid').screenshot({ path: info.outputPath(`${view === page ? 'gm' : 'player'}-${state}.png`) })))
  // Freeze both windows on the same frame even when GPU readback is slow.
  await context.clock.install({ time: new Date('2026-01-01T00:00:00Z') })
  await context.clock.pauseAt(new Date('2026-01-01T00:00:02Z'))
  const original = await capture('rest')
  await Promise.all(views.map(view => view.locator('.gm-grid').evaluate((board, items) => items.forEach((right, index) => board.dispatchEvent(new CustomEvent('battlefield-impact', {
      cancelable: true, detail: { attacker: index + 1, targets: [], result: 'damage', damageType: 'slash',
        gesture: right === 'shield' ? 'bash' : right === 'bow' ? 'bow' : right === 'crossbow' ? 'bolt' : right === 'gun' ? 'bullet' : 'two' },
    }))), props)))
  await context.clock.runFor(32)
  for (const view of views) await expect(view.locator('.gm-grid canvas[data-engine=three3d]')).toHaveAttribute('data-effects', 'true')
  await context.clock.runFor(112)
  for (const view of views) await expect(view.locator('.gm-grid [data-phase="0.52"]')).toHaveCount(props.length)
  const contact = await capture('contact')
  await context.clock.runFor(400)
  for (const view of views) await expect(view.locator('.gm-grid [data-motion]')).toHaveCount(0)
  const recovered = await capture('recovered')
  for (const [index, rest] of original.entries()) {
    expect(contact[index].equals(rest)).toBe(false)
    expect(recovered[index].equals(rest)).toBe(true)
  }
})

for (const facing of ['east', 'west'] as const) {
  for (const renderer of ['3d','legacy']) test(renderer+' two-handed Orc keeps her stance in GM and player windows facing ' + facing, async ({ page, context }, info) => {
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
    await page.goto('/mesa-local/gm?battlefield='+renderer)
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
    if (renderer === '3d') {
      const stages = views.map(view => view.locator('canvas[data-engine=three3d][data-battlefield=ready]'))
      for (const stage of stages) await expect(stage).toHaveAttribute('data-actor-ids',/(^|,)1(,|$)/)
      await context.clock.install({time:new Date('2026-01-01T00:00:00Z')})
      await context.clock.pauseAt(new Date('2026-01-01T00:00:02Z'))
      await shot('rest')
      await button('Confirmar ataque').click()
      await context.clock.runFor(64)
      for (const stage of stages) await expect(stage).toHaveAttribute('data-effects','true')
      const prep = await Promise.all(actors.map(actor=>actor.screenshot()))
      await context.clock.runFor(80)
      await shot('action')
      for (const [index,actor] of actors.entries()) expect((await actor.screenshot()).equals(prep[index])).toBe(false)
      await context.clock.runFor(1800)
      for (const stage of stages) await expect(stage).not.toHaveAttribute('data-effects','true')
      await player.close()
      return
    }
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
    await page.goto('/gm-apresentacao?battlefield=legacy')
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
