import { expect, test } from '@playwright/test'
import { readFile } from 'node:fs/promises'

test('Human workshop edits and round-trips a mirrored bind pose', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', error => errors.push(error.message))
  await page.setViewportSize({ width: 1536, height: 860 })
  await page.goto('/marionette.html')
  const canvas = page.locator('canvas.cell')
  await page.getByLabel('Bind pose').check()
  await page.getByTitle('Face east').click()
  const box = (await canvas.boundingBox())!
  const left = box.x + box.width * (1 - 79 / 192), top = box.y + box.height * 92 / 128
  await page.mouse.move(left, top)
  await page.mouse.down()
  await page.mouse.move(left - box.width / 96, top)
  await page.mouse.up()
  const horizontal = page.getByRole('spinbutton', { name: 'X', exact: true })
  await expect(horizontal).toHaveValue('-13')
  await page.getByTitle('Undo').click()
  await expect(horizontal).toHaveValue('-15')
  await page.getByLabel('Layer', { exact: true }).selectOption('weapon')
  await page.getByTitle('Bring forward').click()
  await page.getByLabel('Visible').uncheck()
  const pending = page.waitForEvent('download')
  await page.getByText('Export', { exact: true }).click()
  const file = await (await pending).path()
  const data = JSON.parse(await readFile(file, 'utf8'))
  expect(data.order.indexOf('weapon')).toBeGreaterThan(data.order.indexOf('support'))
  await page.getByTitle('Reset project').click()
  await expect(page.getByLabel('Visible')).toBeChecked()
  await page.getByLabel('Import', { exact: true }).setInputFiles(file)
  await expect(page.getByLabel('Visible')).not.toBeChecked()
  expect(errors).toEqual([])
})

test('Human previews play, scrub and fit at desktop and phone sizes', async ({ page }, info) => {
  const errors: string[] = []
  page.on('pageerror', error => errors.push(error.message))
  await page.goto('/marionette.html')
  const canvas = page.locator('canvas.cell')
  const pixels = () => canvas.evaluate((element: HTMLCanvasElement) => element.toDataURL())
  for (const width of [1536, 390]) {
    await page.setViewportSize({ width, height: 900 })
    await expect(canvas).toBeVisible()
    expect(await page.evaluate(() => document.body.scrollWidth)).toBe(width)
    expect(await canvas.evaluate((element: HTMLCanvasElement) => {
      const parent = element.parentElement!.getBoundingClientRect(), box = element.getBoundingClientRect()
      const data = element.getContext('2d')!.getImageData(0, 0, element.width, element.height).data
      let count = 0
      for (let offset = 3; offset < data.length; offset += 4) if (data[offset]) {
        const left = box.left + (Math.floor(offset / 4) % element.width) * box.width / element.width
        if (left < parent.left || left >= parent.right) return false
        count++
      }
      return count > 1000
    })).toBe(true)
    await page.screenshot({ path: info.outputPath(`workshop-${width}.png`), fullPage: true })
  }
  await page.getByLabel('Bones').uncheck()
  for (const name of ['A · Smooth', 'B · Pixel', 'C · Key poses']) {
    await page.getByText(name, { exact: true }).click()
    const before = await pixels()
    await page.getByTitle('Play', { exact: true }).click()
    await expect(page.locator('[data-gesture]')).toHaveCount(1)
    await expect.poll(pixels).not.toBe(before)
    await page.getByTitle('Pause').click()
    await page.getByRole('slider').press('Home')
    await expect(page.locator('output')).toHaveText('0 ms')
  }
  expect(errors).toEqual([])
})