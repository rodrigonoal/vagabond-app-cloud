import { selectChoice } from './selection'
import { test, expect, type Page } from '@playwright/test'
import { gmBackup, gmStorageKey, readGmBackup } from '@vagabond/domain/gm-table'
import { legacyIdentity } from '@vagabond/domain/appearance'
import { battleFixture } from '../fixtures/gm-battle'

const study = process.env.IDLE_STUDY
const viewport = { width: 1550, height: 940 }
test.use({ viewport, channel: 'chromium' })
async function setup(page: Page, count: number) {
  if (study) await page.context().routeWebSocket(/token=/, (socket) => socket.onMessage(() => {}))
  const { table, hero, encounter: b, creature } = battleFixture()
  hero.combat!.sprite = { ...legacyIdentity('Elfa'), right: 'sword', left: 'shield', armor: 'medium' }
  b.tokens.length = 1
  Object.assign(b.tokens[0], { x: count === 6 ? 3 : 2, y: 2 })
  b.enemies = []
  const ids = [
    'harpy',
    'bat',
    'imp',
    'wolf',
    'goblin',
    'elemental-fire',
    'ghost',
    'green-slime',
    'dragon-young',
    'troll',
    'golem-iron',
  ]
  for (let i = 0; i < count - 1; i++) {
    const profileId = ids[i] ?? 'goblin',
      id = i + 1
    const name = profileId === 'goblin' ? 'Goblin ' + id : profileId
    b.enemies.push({ ...creature, goblinRole: profileId === 'goblin' ? 'warrior' : undefined, id, name, profileId })
    const x = count <= 12 ? 2 + (id % 4) * 2 : 1 + (id % 10)
    const y = count <= 12 ? 2 + 3 * Math.floor(id / 4) : 1 + Math.floor(id / 10)
    b.tokens.push({
      x,
      y,
      id: id + 1,
      enemyId: id,
      kind: 'enemy',
      name,
      symbol: 'skull',
      color: 'red',
      ...(['harpy', 'imp', 'bat', 'dragon-young'].includes(profileId) && { movementMode: 'fly' }),
    })
  }
  if (count > 12) Object.assign(b.tokens[0], { x: 1, y: 1 })
  const save = gmBackup(table)
  expect(readGmBackup(save)).toBeTruthy()
  await page.addInitScript(
    ([k, v]) => {
      if (!localStorage.getItem(k)) localStorage.setItem(k, v)
      const open = window.open
      window.open = (url, name) => open(url, name, 'popup,width=1160,height=800')
    },
    [gmStorageKey, save]
  )
  await page.goto('/mesa-local/gm')
  await page.getByRole('button', { name: 'Diorama', exact: true }).first().click()
  const [player] = await Promise.all([
    page.waitForEvent('popup'),
    page.getByRole('button', { name: 'Exibir aos jogadores', exact: true }).click(),
  ])
  for (const p of [page, player]) {
    const stage = p.locator('.gm-grid canvas[data-battlefield=ready]')
    await expect.poll(async () => (await stage.getAttribute('data-actor-ids'))?.split(',').length).toBe(count)
  }
  return [page, player]
}
async function sample(page: Page, ms: number) {
  return page.evaluate(async (ms) => {
    const nodes = Array.from(document.querySelectorAll<HTMLElement>('.gm-grid .gm-marker[data-token]'))
    const events: Record<string, number> = {}
    const actors = new Set<string>()
    const watch = new MutationObserver((records) => {
      for (const { target } of records) {
        const pose = (target as HTMLElement).dataset.idlePose
        if (!pose) continue
        events[pose] = (events[pose] ?? 0) + 1
        actors.add((target as HTMLElement).closest<HTMLElement>('.gm-marker')!.dataset.token!)
      }
    })
    for (const n of nodes) watch.observe(n, { attributes: true, attributeFilter: ['data-idle-pose'] })
    const frames: number[] = []
    let last = performance.now()
    const start = last
    await new Promise<void>((resolve) => {
      function frame() {
        const now = performance.now()
        frames.push(now - last)
        last = now
        if (now - start >= ms) resolve()
        else requestAnimationFrame(frame)
      }
      frame()
    })
    watch.disconnect()
    frames.sort((a, b) => a - b)
    return {
      fps: Math.round((1000 * frames.length) / (last - start)),
      p95: Math.round(frames[Math.floor(frames.length * 0.95)]),
      events,
      actors: actors.size,
    }
  }, ms)
}
test('the GM can land and launch a bestiary Harpy in both windows', async ({ page }) => {
  const pages = await setup(page, 6)
  const marker = (p: Page, id: number) => p.locator(`.gm-grid .gm-marker[data-token="${id}"]`)
  const panel = page.getByRole('region', { name: 'Participante selecionado' })
  await marker(page, 2).press('Enter')
  await panel.getByRole('button', { name: 'Pousar', exact: true }).click()
  for (const p of pages) await expect(marker(p, 2)).not.toHaveAttribute('data-airborne', 'true')
  await panel.getByRole('button', { name: 'Voar', exact: true }).click()
  for (const p of pages) await expect(marker(p, 2)).toHaveAttribute('data-airborne', 'true')
  await marker(page, 1).press('Enter')
  await expect(panel.getByRole('button', { name: /^(Voar|Pousar)$/ })).toHaveCount(0)
})

test('idle poses stop for preferences and both views follow the GM setting', async ({ page }) => {
  const pages = await setup(page, 6)
  for (const p of pages) {
    const moving = p.locator('.gm-grid .gm-marker[data-idle-pose]')
    await expect(moving.first()).toBeVisible()
    await p.emulateMedia({ reducedMotion: 'reduce' })
    await expect(moving).toHaveCount(0)
    await p.emulateMedia({ reducedMotion: 'no-preference' })
    await expect(moving.first()).toBeVisible()
  }
  await page.locator('.gm-presentation-settings > summary').click()
  await page.getByLabel('Animações em repouso').uncheck()
  for (const p of pages) await expect(p.locator('.gm-grid .gm-marker[data-idle-pose]')).toHaveCount(0)
})
test('gesture interrupts a raised pose and the same actor resumes in both windows', async ({ page }) => {
  const pages = await setup(page, 6)
  const actor = (p: Page) => p.locator('.gm-grid .gm-marker[data-token="1"]')
  await actor(page).press('Enter')
  const panel = page.getByRole('region', { name: 'Participante selecionado' })
  await selectChoice(panel.getByLabel('Ação para consultar'), 'weapon-0')
  await expect(panel.getByLabel('Adicionar alvo')).toHaveValue('creature-1')
  await panel.getByRole('button', { name: 'Acertou', exact: true }).click()
  await panel.getByLabel('Dano informado', { exact: true }).fill('4')
  for (const p of pages) await p.evaluate(() => document.documentElement.style.setProperty('--gm-tempo', '1.6'))
  await expect(actor(page)).toHaveAttribute('data-idle-pose', /breath/, { timeout: 6500 })
  await panel.getByRole('button', { name: 'Confirmar ataque', exact: true }).click()
  await Promise.all(
    pages.map(async (p) => {
      await expect(actor(p)).toHaveAttribute('data-gesture', /swing|two|fist/)
      await expect(actor(p)).not.toHaveAttribute('data-idle-pose', /.+/)
      await expect(actor(p)).toHaveAttribute('data-idle-pose', /breath/, { timeout: 9000 })
    })
  )
})
if (study) {
  for (const t of ['A', 'B', 'C', 'D'] as const)
    test('record ' + t, async ({ browser, baseURL }) => {
      test.setTimeout(80000)
      const context = await browser.newContext({
        baseURL,
        viewport,
        recordVideo: { dir: 'test-results-art/videos', size: viewport },
      })
      const page = await context.newPage()
      const pages = await setup(page, 12)
      for (const p of pages)
        await p.evaluate(async (t) => {
          const path = '/src/art/idle.ts'
          ;(await import(path)).idleTreatment(t)
        }, t)
      await page.waitForTimeout(1000)
      console.log(t, JSON.stringify(await Promise.all(pages.map((p) => sample(p, 32100)))))
      const video = page.video()!
      await context.close()
      await video.saveAs('test-results-art/videos/idle-' + t + '.webm')
    })
  for (const n of [6, 30, 60])
    test('benchmark ' + n, async ({ page }) => {
      const pages = await setup(page, n)
      const results = await Promise.all(pages.map((p) => sample(p, 10600)))
      console.log(n, JSON.stringify(results))
      for (const result of results) expect(result.actors).toBeGreaterThan(n * 0.7)
    })
}
