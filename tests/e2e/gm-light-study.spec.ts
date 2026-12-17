import { expect, test } from '@playwright/test'
import {
  gmPresentationChannel,
  initialGmPresentationSettings,
  isPresentationMessage,
  projectGmScene,
} from '@vagabond/domain/gm-presentation'
import { recipeIds } from '@vagabond/domain/gm-environment-recipes'
import { generateGmTacticalDraft } from '@vagabond/domain/gm-tactical-draft'
import { gmAreaCoverage } from '@vagabond/domain/gm-area-geometry'
import { party } from '../fixtures/gm-expedition'

test('public lighting study at the harbor and across all environment recipes', async ({ page }, info) => {
  test.skip(!process.env.LIGHT_STUDY, 'Opt-in full visual review')
  test.setTimeout(300000)
  const key = 'e'.repeat(24)
  const channel = gmPresentationChannel(key)
  await page.setViewportSize({ width: 1392, height: 820 })
  await page.addInitScript((k) => {
    window.name = 'vagabond-player-view-' + k
  }, key)
  await page.goto('/gm-apresentacao')
  const grid = page.locator('.gm-public-map')
  let revision = 0
  const boards = [
    ...[32, 7, 19, 49, 81].map((seed) => ({ environment: 'frozenDocks' as const, seed })),
    ...recipeIds.map((environment) => ({ environment, seed: 106 })),
  ]
  for (const { environment, seed } of boards) {
    const heroes = party()
    const draft = generateGmTacticalDraft(
      {
        seed,
        heroes,
        size: 'medium',
        distance: 'standard',
        mode: 'full',
        layout: { environment },
        manual: ['bandit', 'archer', seed === 106 ? 'dragon-young' : 'thug'].map((profileId) => ({
          profileId,
          copies: 1,
        })),
      },
      gmAreaCoverage,
    )
    expect(draft.status, environment).toBe('ready')
    const encounter = draft.board!
    const ambient =
      seed === 49 ? 'lit' : seed === 106 ? (revision % 4 === 2 ? 'dim' : 'dark') : seed === 19 ? 'dim' : 'dark'
    encounter.lighting = { profile: 'dungeon', ...encounter.lighting, level: 'atmospheric', ambient }
    if (environment === 'frozenDocks') encounter.weather = { snow: seed !== 7, fog: seed === 106 || seed === 81 }
    const scene = projectGmScene(
      { encounter, heroes },
      { ...initialGmPresentationSettings, grid: false, names: false, healthBars: false },
      'pt',
    )
    const packet = { type: 'scene', scene, revision: ++revision }
    expect(isPresentationMessage(packet), environment).toBe(true)
    const send = () =>
      page.evaluate(
        ({ channel, packet }) => {
          const bc = new BroadcastChannel(channel)
          bc.postMessage(packet)
          bc.close()
        },
        { channel, packet },
      )
    if (revision === 1)
      await expect(async () => {
        await send()
        await expect(grid).toBeVisible({ timeout: 500 })
      }).toPass({ timeout: 30000 })
    else await send()
    await page.waitForTimeout(380)
    await expect(grid.locator('.gm-atmosphere')).toHaveAttribute('data-ambient', ambient)
    await grid.locator('img').evaluateAll((imgs: HTMLImageElement[]) => Promise.all(imgs.map((el) => el.decode())))
    await expect(grid.locator('canvas.pixel-sprite[data-profile]')).toHaveCount(3)
    await expect(grid.locator('canvas.pixel-sprite')).toHaveCount(6)
    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))))
    await page.screenshot({ path: info.outputPath(environment + '-' + seed + '.png') })
  }
})
