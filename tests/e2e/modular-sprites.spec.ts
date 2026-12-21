import { expect, test } from '@playwright/test'

// This comparison page and its baseline are excluded from deployed builds.
test.skip(process.env.VAGABOND_TEST_PREVIEW === '1', 'Development gallery')

test('lossless book bindings match frozen artwork in both facings', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', error => errors.push(error.message))
  await page.goto('/modular-sprites.html')
  await expect(page.locator('#action')).toHaveValue('Cast')
  await page.getByRole('button', { name: 'Check all frames' }).click()
  await expect(page.locator('#report')).toHaveText('150 renders · 0 pixels changed')
  await expect(page.locator('#event')).toHaveText('cast at 158 ms')
  await expect(page.locator('#example option')).toHaveText([
    'Human · Spellbook', 'Human · Shortsword + Spellbook', 'Elf · Spellbook',
    'Orc · Shortsword + Spellbook', 'Dwarf · Shortsword + Spellbook',
    'Harpy · Shortsword + Spellbook', 'Centaur · Spellbook',
  ])
  await page.locator('#example').selectOption({ label: 'Human · Shortsword + Spellbook' })
  await expect(page.locator('#event')).toHaveText('cast at 205 ms')
  await page.locator('#action').selectOption('Slash')
  await expect(page.locator('#event')).toHaveText('contact at 154 ms')
  await page.getByRole('button', { name: 'Next pose' }).click()
  await expect(page.locator('#time')).toContainText('Pose 2')
  await page.locator('#facing').selectOption('East')
  await expect(page.locator('#difference')).toHaveText('0 pixels changed')
  await page.locator('#scale').selectOption('1')
  await expect(page.locator('canvas').first()).toHaveCSS('width', '192px')
  await page.getByRole('button', { name: 'Play', exact: true }).click()
  await expect(page.locator('#time')).not.toContainText('Pose 2')
  await page.getByRole('button', { name: 'Pause' }).click()
  await page.setViewportSize({ width: 390, height: 844 })
  await page.locator('#example').selectOption({ label: 'Harpy · Shortsword + Spellbook' })
  await page.locator('#scale').selectOption('2')
  await page.getByRole('button', { name: 'Next pose' }).click()
  await expect(page.locator('#difference')).toHaveText('0 pixels changed')
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390)
  expect(errors).toEqual([])
})
