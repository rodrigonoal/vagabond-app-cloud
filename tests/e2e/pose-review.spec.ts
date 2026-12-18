import { test, expect } from '@playwright/test'
import { readFileSync, readdirSync } from 'node:fs'
import { battleFixture } from '../fixtures/gm-battle'
import { gmBackup, gmStorageKey, newEncounter, readGmBackup } from '@vagabond/domain/gm-table'
import type { Study, Equipment } from '../../apps/web/src/art/body-poses'

const dir = 'apps/web/src/art/atlas'
const samples = readdirSync(dir)
  .filter((name) => /^pose-.*\.json$/.test(name))
  .map((file) => JSON.parse(readFileSync(dir + '/' + file, 'utf8')) as Study)

for (const study of samples) {
  const actor = study.look.ancestry
  test('review the illustrated ' + actor + ' poses at both facings and three sizes', async ({ page }, info) => {
    const errors: string[] = []
    page.on('pageerror', (e) => errors.push(e.message))
    page.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text())
    })
    await page.setViewportSize({ width: 1390, height: 1040 })
    await page.goto('/pose-review.html?actor=' + actor + '&speed=0')
    await expect(page.locator('#proof')).toHaveAttribute('data-actor', actor)
    await expect(page.locator('article')).toHaveCount(12)
    await expect(page.locator('article [data-gesture]')).toHaveCount(3)
    const snapshot = async (label: string) => {
      await page.waitForTimeout(300)
      await page.locator('main').screenshot({ path: info.outputPath(actor + '-' + label + '.png') })
    }
    await snapshot('native')
    await page.getByRole('button', { name: 'Body poses' }).click()
    await expect(page.locator('[data-family]')).toHaveCount(7)
    await snapshot('poses')
    await page.getByRole('button', { name: 'Body poses' }).click()
    await page.setViewportSize({ width: 1820, height: 1040 })
    await page.getByRole('button', { name: '2×' }).click()
    await snapshot('large')
    await page.getByRole('button', { name: 'Face east' }).click()
    await page.getByRole('button', { name: 'Table' }).click()
    await page.setViewportSize({ width: 990, height: 770 })
    await snapshot('east')
    await page.getByRole('button', { name: 'Play' }).click()
    const frame = page.locator('article').filter({ hasText: 'Sword strike' }).locator('[data-family]')
    await expect(frame).toHaveAttribute('data-family', 'strike')
    await expect(frame).toHaveAttribute('data-family', 'single')
    await page.getByRole('button', { name: 'Slow' }).click()
    await expect(frame).toHaveAttribute('data-family', 'strike')
    await expect(frame).toHaveAttribute('data-family', 'single')
    expect(errors).toEqual([])
  })
}

test('compare the pilot on GM and player markers at the existing cell scale', async ({ page, context }, info) => {
  // The comparison renders only in these isolated test windows. No preview flag,
  // extra metadata or private pilot assets are sent to a player's table.
  const { table, hero } = battleFixture()
  const board = newEncounter(1, 'Pátio')
  board.surface = 'stone'
  board.columns = 13
  board.rows = 14
  table.sessions[0].encounters = [board]
  table.heroes = []
  const equipment: Equipment[] = [
    {},
    { right: 'sword' },
    { right: 'axe', both: true },
    { right: 'bow', both: true },
    { right: 'sword', left: 'shield' },
    {},
  ]
  for (const [row, study] of samples.entries()) {
    for (const [col, gear] of equipment.entries()) {
      const id = row * 6 + col + 1
      table.heroes.push({
        ...hero,
        cloudHeroId: undefined,
        id,
        name: study.look.ancestry + ' ' + id,
        ancestry: study.look.ancestry,
        combat: { ...hero.combat!, sprite: { ...study.look, ...gear } },
      })
      board.heroIds.push(id)
      board.tokens.push({
        id,
        heroId: id,
        x: 1 + col * 2,
        y: 3 + row * 3,
        kind: 'hero',
        name: '',
        color: 'blue',
        symbol: 'initials',
        facing: col > 3 ? 'east' : 'west',
        publication: { visible: true },
      })
    }
  }
  const save = gmBackup(table)
  expect(readGmBackup(save)).toBeTruthy()
  await page.setViewportSize({ width: 1630, height: 960 })
  await page.addInitScript(
    ([key, data]) => {
      localStorage.setItem(key, data)
      localStorage.setItem(
        'vagabond-gm-map-labels',
        JSON.stringify({ health: false, names: false, conditions: false })
      )
      localStorage.setItem(
        'vagabond-gm-presentation-settings',
        JSON.stringify({ idleAnimations: false, names: false, heroHealth: false, healthBars: false })
      )
    },
    [gmStorageKey, save]
  )
  await page.goto('/mesa-local/gm')
  await page.getByRole('button', { name: 'Diorama', exact: true }).first().click()
  const popup = context.waitForEvent('page')
  await page.getByRole('button', { name: 'Exibir aos jogadores' }).click()
  const participant = await popup
  await participant.setViewportSize({ width: 1100, height: 770 })
  const hashes: string[][] = []
  for (const [label, p] of [
    ['gm', page],
    ['public', participant],
  ] as const) {
    const map = p.locator('.gm-grid').first()
    await expect(map.locator('.gm-marker canvas[data-grounded]')).toHaveCount(board.tokens.length)
    await map.screenshot({ path: info.outputPath(label + '-current.png'), animations: 'disabled' })
    const renders = await map.evaluate(
      async (grid, { samples, equipment }) => {
        const modulePath = '/src/art/body-poses.ts'
        const {
          paintPose,
          studyWidth,
          studyHeight,
          studyTop,
          stanceFor,
        }: typeof import('../../apps/web/src/art/body-poses') = await import(modulePath)
        return samples.flatMap((study, row) =>
          equipment.map((gear, col) => {
            const id = row * 6 + col + 1
            const c = grid.querySelector<HTMLCanvasElement>('[data-token="' + id + '"] canvas[data-grounded]')!
            const before = c.getBoundingClientRect()
            const scale = before.width / c.width
            c.width = studyWidth
            c.height = studyHeight
            c.style.setProperty('--portrait-span', String(studyWidth / 96))
            c.style.setProperty('--ground-offset', (-100 * (92 + studyTop)) / studyHeight + '%')
            paintPose(
              c.getContext('2d')!,
              study,
              gear,
              col === 5 ? 'cast' : stanceFor(gear),
              c.dataset.mirrored === 'true'
            )
            const after = c.getBoundingClientRect()
            if (Math.abs(after.width / studyWidth - scale) > 0.01 || Math.abs(before.bottom - after.bottom) > 0.1)
              throw Error('Marker scale or feet moved')
            return c.toDataURL()
          })
        )
      },
      { samples, equipment }
    )
    hashes.push(renders)
    await map.screenshot({ path: info.outputPath(label + '-pilot.png'), animations: 'disabled' })
  }
  expect(hashes[0].every((hash, i) => hash === hashes[1][i])).toBe(true)
})
