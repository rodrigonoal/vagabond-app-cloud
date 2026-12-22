import { savedGmTable } from './gm-workspace-navigation'
import { catalog } from '@vagabond/domain/appearance'
import { idleClock } from '../../apps/web/src/art/idle-profile'
import { expect, test, type Locator } from '@playwright/test'
import { deriveCharacter } from '@vagabond/domain/character'
import type { Decisions } from '@vagabond/domain/choices'
import { gmSharedSheetContext } from '@vagabond/domain/gm-hero-combat'
import {
  gmBackup,
  readGmBackup,
  gmHeroAppearance,
  gmStorageKey,
  initialGmTable,
  newEncounter,
} from '@vagabond/domain/gm-table'
import {
  gmPresentationChannel,
  initialGmPresentationSettings,
  projectGmScene,
} from '@vagabond/domain/gm-presentation'
import { advancedPlayClass } from '../fixtures/class-play'
import { selectChoice } from './selection'

function party() {
  const table = initialGmTable()
  const board = newEncounter(1, 'Pátio')
  table.sessions[0].encounters = [board]
  board.columns = 13
  board.rows = 8
  board.surface = 'stone'
  const choices: Decisions = {
    ...advancedPlayClass('barbarian', 1),
    name: 'Íris',
    ancestry: 'harpy',
    gender: 'feminine',
    ancestryCastSkill: 'performance',
    resistance: '',
    purchases: [{ id: 'handaxe', quantity: 2 }],
    weapons: [
      { item: 'handaxe', copy: 1, grip: '1h', hand: 'left' },
      { item: 'handaxe', copy: 2, grip: '1h', hand: 'right' },
    ],
    tracking: { concentration: ['ability-harpy-flight'] },
  }
  // A GM can assign flight speed independently of the player's Focus.
  const sheet = deriveCharacter({ ...choices, tracking: undefined })
  const { combat } = gmSharedSheetContext(sheet, choices.tracking, choices)
  expect(combat.sprite).toMatchObject({ left: 'axe', right: 'axe' })
  combat.modes = ['fly']
  table.heroes = []
  for (const [i, facing] of (['west', 'east'] as const).entries()) {
    for (const [j, movementMode] of (['walk', 'fly'] as const).entries()) {
      for (const [k, item] of (
        [{}, { left: 'axe', right: 'axe' }, { right: 'bow', both: true }] as const
      ).entries()) {
        const id = 6 * j + 3 * i + k + 1
        table.heroes.push({
          id,
          name: 'Íris ' + id,
          ancestry: 'Harpia',
          heroClass: 'Bárbaro',
          speed: 10,
          conditions: [],
          level: 1,
          hp: 8,
          maxHp: 8,
          armor: 0,
          saves: { fortitude: 12, reflex: 13, will: 15 },
          notes: '',
          archived: false,
          ...gmHeroAppearance(),
          combat: { ...combat, sprite: { ancestry: 'harpy', gender: 'feminine', ...item } },
        })
        board.heroIds.push(id)
        board.tokens.push({
          id,
          heroId: id,
          x: 1 + 2 * (i * 3 + k),
          y: 2 + j * 3,
          facing,
          movementMode,
          name: '',
          kind: 'hero',
          color: 'blue',
          symbol: 'initials',
          publication: { visible: true },
        })
      }
    }
  }
  return { table, board, choices }
}

const image = (el: Locator) => el.evaluate((c: HTMLCanvasElement) => c.toDataURL())

test('Harpy editor is landed while a focused Play Sheet is airborne', async ({ page }, info) => {
  const { choices } = party()
  choices.weapons = []
  await page.setViewportSize({ width: 1400, height: 940 })
  await page.addInitScript(
    (c) => localStorage.setItem('vagabond-character-draft', JSON.stringify({ version: 2, choices: c })),
    choices
  )
  await page.goto('/mesa-local/ficha')
  await page.locator('.character-portrait-button').click()
  await page.getByRole('button', { name: 'Editar miniatura' }).click()
  const preview = page.locator('.look-preview canvas')
  await expect(preview).toBeVisible()
  await expect(preview).not.toHaveAttribute('data-flight')
  const west = await image(preview)
  const stage = page.locator('.look-stage')
  await stage.screenshot({ path: info.outputPath('editor-west.png') })
  await page.getByRole('button', { name: 'Inverter prévia' }).click()
  await expect.poll(() => image(preview)).not.toBe(west)
  await stage.screenshot({ path: info.outputPath('editor-east.png') })
  await page.keyboard.press('Escape')
  await page.getByRole('button', { name: 'Jogar', exact: true }).click()
  const portrait = page.locator('.character-portrait-display')
  const canvas = portrait.locator('canvas.pixel-sprite')
  await expect(canvas).toHaveAttribute('data-flight', 'true')
  await canvas.screenshot({ path: info.outputPath('air.png') })
  await page.getByRole('button', { name: /Encerrar concentração em Voo de Harpia/i }).click()
  await expect(canvas).not.toHaveAttribute('data-flight')
  expect((await image(canvas)) === west).toBe(true)
  await canvas.screenshot({ path: info.outputPath('ground.png') })
})

test('five wing illustrations at independent speeds on the GM and player maps', async ({
  browser,
  baseURL,
}, info) => {
  const { table, board } = party()
  const viewport = { width: 1630, height: 960 }
  const record = !!process.env.HARPY_STUDY
  const context = await browser.newContext({
    baseURL,
    viewport,
    reducedMotion: 'no-preference',
    ...(record && { recordVideo: { dir: info.outputPath('raw'), size: viewport } }),
  })
  const ids = Array.from({ length: 240 }, (_, i) => i + 20).sort(
    (a, b) => idleClock(a, 'medium').period - idleClock(b, 'medium').period
  )
  const periods: number[] = []
  table.heroes.forEach(({ combat }, index) => {
    const k = index % 6
    const gender = k % 2 ? 'feminine' : 'masculine'
    const { defaults, options } = catalog({ ancestry: 'harpy', gender })
    combat!.sprite = {
      ancestry: 'harpy',
      gender,
      appearance: {
        ...defaults,
        hair: options.hair[k],
        wingColor: options.wingColor![k],
        outfit: options.outfit[k + (k >= 3 ? 2 : 0)],
        fabric: ['teal', 'rose', 'indigo', 'moss', 'coal', 'rust'][k] as typeof defaults.fabric,
      },
    }
    if (index >= 6) {
      const id = ids[[0, 120, 239, 14, 126, 232][k]]
      board.tokens[index].id = id
      periods.push(Math.round(idleClock(id, 'medium').period))
    }
  })
  console.log('West and east cycles (ms)', periods)
  const save = gmBackup(table)
  expect(readGmBackup(save)).toBeTruthy()
  // Use the same compositor and clock for the comparison, with equal holds
  // only in the recorded control. The shipped code contains no study switch.
  if (process.env.HARPY_STUDY === 'even')
    await context.route('**/src/art/idle-profile.ts*', async (route) => {
      const response = await route.fetch()
      const source = await response.text()
      const body = source.replace(
        /end: 0\.(17|28|45|69)\b/g,
        (_, key: string) => 'end: ' + ({ 17: 0.2, 28: 0.4, 45: 0.6, 69: 0.8 } as Record<string, number>)[key]
      )
      expect(body).not.toBe(source)
      await route.fulfill({ response, body })
    })
  const page = await context.newPage()
  await page.addInitScript(
    ([k, v]) => {
      localStorage.setItem(k, v)
      localStorage.setItem(
        'vagabond-gm-map-labels',
        JSON.stringify({ health: false, names: false, conditions: false })
      )
      const open = window.open
      window.open = (url, name) => open(url, name, 'popup,width=1200,height=840')
    },
    [gmStorageKey, save]
  )
  try {
    await page.goto('/mesa-local/gm')
    await page.getByRole('button', { name: 'Diorama', exact: true }).first().click()
    const [player] = await Promise.all([
      page.waitForEvent('popup'),
      page.getByRole('button', { name: 'Exibir aos jogadores' }).click(),
    ])
    const check = async (window: typeof page) => {
      const grid = window.locator('.gm-grid').first()
      const birds = grid.locator('canvas[data-flight]')
      await expect(birds).toHaveCount(6)
      await expect(birds.first()).toHaveAttribute('data-idle-pose', /wing-/)
      await window.waitForTimeout(1000)
      const sample = await birds.evaluateAll(
        async (birds, ms) => {
          const times: number[] = []
          const changes = birds.map(() => new Map<string, string>())
          const order: string[] = []
          const watch = new MutationObserver((events) => {
            for (const { target } of events) {
              const c = target as HTMLCanvasElement
              const pose = c.dataset.idlePose
              if (!pose) continue
              const i = birds.indexOf(c)
              if (i === 0) order.push(pose)
              if (!changes[i].has(pose)) changes[i].set(pose, c.toDataURL())
            }
          })
          birds.forEach((c) => watch.observe(c, { attributes: true, attributeFilter: ['data-idle-pose'] }))
          const start = performance.now()
          let last = start
          await new Promise<void>((resolve) => {
            function frame(now: number) {
              times.push(now - last)
              last = now
              if (now - start >= ms) resolve()
              else requestAnimationFrame(frame)
            }
            requestAnimationFrame(frame)
          })
          watch.disconnect()
          return {
            order,
            poses: changes.map((m) => new Set(m.values()).size),
            fps: Math.round((1000 * times.length) / (last - start)),
            p95: Math.round(times.sort((a, b) => a - b)[Math.floor(times.length * 0.95)]),
          }
        },
        record || process.env.HARPY_BENCH ? 10500 : 3100
      )
      console.log(window.url().split('?')[0], sample.poses, sample.fps, sample.p95)
      expect(sample.poses).toEqual([5, 5, 5, 5, 5, 5])
      expect(sample.order.join(' ')).toContain('wing-0 medium-wing-1 medium-wing-2 medium-wing-3 medium-wing-4')
      await grid.screenshot({ path: info.outputPath(window === page ? 'desk.png' : 'player.png') })
    }
    await Promise.all([check(page), check(player)])
  } finally {
    const video = page.video()
    await context.close()
    if (video) await video.saveAs(info.outputPath('cycles.webm'))
  }
})

test('Harpy can take off and land directly from the tactical inspector with a walk-only sheet', async ({
  page,
  context,
}, info) => {
  const { table } = party()
  const harp = table.heroes[1]
  harp.name = 'Harp'
  harp.speed = 12
  harp.combat!.modes = []
  await page.setViewportSize({ width: 1435, height: 700 })
  await page.addInitScript(
    ([k, v]) => {
      if (!localStorage.getItem(k)) localStorage.setItem(k, v)
    },
    [gmStorageKey, gmBackup(table)]
  )
  await page.goto('/mesa-local/gm')
  await page.getByRole('button', { name: 'Tática', exact: true }).first().click()
  const marker = '[data-token="2"]'
  const gm = page.locator('.gm-grid').first().locator(marker)
  await gm.click()
  const inspector = page.getByRole('region', { name: 'Participante selecionado' })
  const fly = inspector.getByRole('button', { name: 'Voar', exact: true })
  const land = inspector.getByRole('button', { name: 'Pousar', exact: true })
  const summary = inspector.locator('.gm-movement-panel > summary').first()
  await expect(summary).toHaveText('Movimento')
  await expect(inspector.locator('.gm-movement-panel[open]')).toHaveCount(0)
  await expect(fly).toBeInViewport()
  await inspector.screenshot({ path: info.outputPath('takeoff.png'), animations: 'disabled' })
  const popup = context.waitForEvent('page')
  await page.getByRole('button', { name: 'Exibir aos jogadores' }).click()
  const player = (await popup).locator('.gm-public-map').locator(marker)
  const check = async (active: boolean) => {
    for (const token of [gm, player]) {
      await expect(token).toBeVisible()
      if (active) await expect(token).toHaveAttribute('data-airborne', 'true')
      else await expect(token).not.toHaveAttribute('data-airborne')
    }
    await expect(active ? land : fly).toBeVisible()
    await expect(summary).toHaveText(active ? /^Movimento\s*Voo$/ : 'Movimento')
  }
  await fly.click()
  const prompt = page.getByRole('dialog', { name: /Voo de Harpia/ })
  await prompt.getByRole('button', { name: 'Cancelar' }).click()
  await check(false)
  await fly.click()
  await prompt.getByRole('button', { name: 'Guardar equipamentos e voar' }).click()
  await check(true)
  await inspector.screenshot({ path: info.outputPath('landing.png'), animations: 'disabled' })
  await land.click()
  await check(false)
  await fly.click()
  await check(true)
  await expect
    .poll(
      async () =>
        (await savedGmTable(page))?.sessions[0].encounters[0].tokens.find((t) => t.id === 2)?.movementMode
    )
    .toBe('fly')
  await page.reload()
  await gm.click()
  await expect(land).toBeVisible()
  await land.click()
  await expect(fly).toBeVisible()
  await expect(summary).toHaveText('Movimento')
})

test('GM and audience follow the Harpy movement selector even when hands change', async ({
  page,
  context,
}, info) => {
  test.setTimeout(120000)
  const { table } = party()
  await page.setViewportSize({ width: 1680, height: 1050 })
  await page.addInitScript(
    ([k, v]) => {
      localStorage.setItem(k, v)
      localStorage.setItem('vagabond-gm-presentation-settings', JSON.stringify({ idleAnimations: false }))
      localStorage.setItem(
        'vagabond-gm-map-labels',
        JSON.stringify({ health: false, names: false, conditions: false })
      )
    },
    [gmStorageKey, gmBackup(table)]
  )
  await page.goto('/mesa-local/gm')
  await page.getByRole('button', { name: 'Diorama', exact: true }).first().click()
  const map = page.locator('.gm-grid').first()
  await expect(map.locator('canvas.pixel-sprite')).toHaveCount(12)
  const next = context.waitForEvent('page')
  await page.getByRole('button', { name: 'Exibir aos jogadores' }).click()
  const audience = await next
  await audience.setViewportSize({ width: 1200, height: 840 })
  const projection = audience.locator('.gm-public-map')
  for (const [name, grid] of [
    ['gm', map],
    ['audience', projection],
  ] as const) {
    await expect(grid.locator('canvas.pixel-sprite[data-flight]')).toHaveCount(6)
    await expect(grid.locator('[data-airborne] canvas.pixel-sprite[data-flight]')).toHaveCount(6)
    await grid.screenshot({ path: info.outputPath(name + '.png'), animations: 'disabled' })
  }
  const actor = (grid: Locator, id: number) => grid.locator('[data-token="' + id + '"] canvas.pixel-sprite')
  for (let id = 1; id <= 12; id++)
    expect((await image(actor(map, id))) === (await image(actor(projection, id))), String(id)).toBe(true)
  const hero = map.locator('[data-token="2"]')
  await hero.click()
  const toggle = page.locator('.gm-movement-panel > summary').first()
  await toggle.click()
  const selector = page.getByRole('combobox', { name: 'Tipo de movimento' })
  await selectChoice(selector, 'fly')
  const ask = page.getByRole('dialog', { name: /Voo de Harpia/i })
  await expect(ask).toContainText('duas mãos livres')
  await ask.screenshot({ path: info.outputPath('stow.png'), animations: 'disabled' })
  await ask.getByRole('button', { name: 'Cancelar' }).click()
  await expect(actor(map, 2)).not.toHaveAttribute('data-flight')
  await selectChoice(selector, 'fly')
  await ask.getByRole('button', { name: 'Guardar equipamentos e voar' }).click()
  for (const grid of [map, projection]) {
    await expect(actor(grid, 2)).toHaveAttribute('data-flight', 'true')
    expect((await image(actor(grid, 2))) === (await image(actor(grid, 8)))).toBe(true)
  }
  const hands = async () => (await savedGmTable(page))!.heroes.find((h) => h.id === 2)!.combat!.loadout!
  await expect.poll(async () => (await hands()).left).toBeUndefined()
  await page
    .getByRole('button', { name: /^Desfazer/ })
    .first()
    .click()
  for (const grid of [map, projection]) await expect(actor(grid, 2)).not.toHaveAttribute('data-flight')
  await expect.poll(async () => (await hands()).left).toContain('handaxe')
  if (!(await selector.isVisible())) await toggle.click()
  await selectChoice(selector, 'fly')
  await ask.getByRole('button', { name: /Exceção do Mestre/ }).click()
  await expect(actor(map, 2)).toHaveAttribute('data-flight', 'true')
  await expect.poll(async () => (await hands()).left).toContain('handaxe')
  expect(await image(actor(map, 2))).toBe(await image(actor(map, 7)))
  await selectChoice(selector, 'walk')
  await selectChoice(selector, 'fly')
  await ask.getByRole('button', { name: 'Guardar equipamentos e voar' }).click()
  await page.getByRole('button', { name: 'Equipar', exact: true }).first().click()
  const kit = page.locator('.gm-kit')
  await expect(kit.locator('canvas.pixel-sprite')).toHaveAttribute('data-flight', 'true')
  await expect(kit.getByLabel('Mão direita')).toBeDisabled()
  await expect(kit.getByLabel('Mão esquerda')).toBeDisabled()
  await expect(kit).toContainText('×2')
  await kit.getByRole('checkbox', { name: /Exceção do Mestre/ }).check()
  await expect(kit.getByLabel('Mão direita')).toBeEnabled()
  await kit.getByRole('button', { name: 'Aplicar na mesa' }).click()
  for (const grid of [map, projection]) {
    await expect.poll(async () => (await image(actor(grid, 2))) === (await image(actor(grid, 7)))).toBe(true)
    await expect(actor(grid, 2)).toHaveAttribute('data-flight', 'true')
  }
  if (!(await selector.isVisible())) await toggle.click()
  await selectChoice(selector, 'walk')
  for (const grid of [map, projection]) {
    await expect(actor(grid, 2)).not.toHaveAttribute('data-flight')
    expect((await image(actor(grid, 2))) === (await image(actor(grid, 1)))).toBe(true)
  }
})

test('Only grounded Harpies show hand gestures during attacks', async ({ page }, info) => {
  const { table, board } = party()
  board.tokens.push({
    id: 99,
    kind: 'npc',
    symbol: 'skull',
    name: '',
    color: 'red',
    x: 6,
    y: 0,
    publication: { visible: true },
  })
  const scene = projectGmScene(
    { encounter: board, heroes: table.heroes },
    {
      ...initialGmPresentationSettings,
      idleAnimations: false,
      names: false,
      heroHealth: false,
      healthBars: false,
    },
    'pt'
  )
  const key = 'e'.repeat(24)
  await page.setViewportSize({ width: 1200, height: 840 })
  await page.addInitScript((k) => {
    window.name = 'vagabond-player-view-' + k
  }, key)
  await page.goto('/gm-apresentacao')
  const grid = page.locator('.gm-public-map')
  const send = async (batch: object[]) =>
    page.evaluate(
      ([k, events]) => {
        const bc = new BroadcastChannel(k)
        for (const payload of events) bc.postMessage(payload)
        bc.close()
      },
      [gmPresentationChannel(key), batch] as const
    )
  await expect(async () => {
    await send([{ type: 'scene', scene, revision: 1 }])
    await expect(grid.locator('canvas.pixel-sprite')).toHaveCount(12, { timeout: 500 })
  }).toPass({ timeout: 30000 })
  await page.waitForTimeout(330)
  const snapshot = () =>
    grid
      .locator('canvas.pixel-sprite')
      .evaluateAll((nodes) => nodes.map((el) => (el as HTMLCanvasElement).toDataURL()))
  const original = await snapshot()
  await grid.screenshot({ path: info.outputPath('idle.png') })
  const start = new Date('2026-01-02T03:04:05')
  await page.clock.install({ time: start })
  await page.clock.pauseAt(new Date(start.getTime() + 1000))
  await send(
    table.heroes.map(({ id }, index) => ({
      type: 'impact',
      revision: 1,
      sequence: index + 1,
      attacker: id,
      targets: [99],
      result: 'damage',
      damageType: 'slash',
      gesture: ['bow', 'fist', 'swing'][id % 3],
      hand: id === 2 || id === 8 ? 'left' : 'right',
    }))
  )
  await expect(grid.locator('.gm-impact[data-attacker="12"]')).toHaveCount(1)
  await page.clock.runFor(120)
  await expect(grid.locator('[data-gesture]')).toHaveCount(6)
  await expect(grid.locator('[data-airborne] .gm-gesture-arm')).toHaveCount(0)
  expect((await snapshot()).slice(6)).toEqual(original.slice(6))
  await grid.screenshot({ path: info.outputPath('contact.png') })
  await page.clock.runFor(350)
  await expect(grid.locator('[data-gesture]')).toHaveCount(0)
  expect(await snapshot()).toEqual(original)
  await page.clock.resume()
})
